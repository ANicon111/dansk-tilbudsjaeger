import json
import os
import tempfile
import time
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; DanskTilbudsjaeger/1.0)",
    "Accept": "application/json",
}
DEFAULT_RETRIES = 3
DEFAULT_BACKOFF_SECONDS = 2.0
DEFAULT_TIMEOUT_SECONDS = 30
RETRYABLE_HTTP_CODES = {408, 425, 429, 500, 502, 503, 504}


def fetch_json(
    url: str,
    *,
    headers: dict[str, str] | None = None,
    retries: int = DEFAULT_RETRIES,
    backoff: float = DEFAULT_BACKOFF_SECONDS,
    timeout: int = DEFAULT_TIMEOUT_SECONDS,
) -> Any:
    """Fetch and parse JSON from a URL with retry and exponential backoff.

    Performs 1 initial attempt plus up to ``retries`` retry attempts (4 total calls
    when retries=3) for transient network, HTTP, and JSON decoding errors.
    """
    req_headers = {**DEFAULT_HEADERS, **(headers or {})}
    last_error: Exception | None = None

    total_attempts = max(1, retries + 1)
    for attempt in range(1, total_attempts + 1):
        req = Request(url, headers=req_headers)
        try:
            with urlopen(req, timeout=timeout) as response:
                raw = response.read().decode("utf-8")
                return json.loads(raw)
        except HTTPError as err:
            last_error = err
            retryable = err.code in RETRYABLE_HTTP_CODES
            if not retryable or attempt >= total_attempts:
                break
            delay = backoff * (2 ** (attempt - 1))
            print(
                f"[retry {attempt}/{retries}] HTTP {err.code} for {url}; retrying in {delay:.1f}s..."
            )
            time.sleep(delay)
        except (URLError, TimeoutError, json.JSONDecodeError, OSError) as err:
            last_error = err
            if attempt >= total_attempts:
                break
            delay = backoff * (2 ** (attempt - 1))
            print(
                f"[retry {attempt}/{retries}] {type(err).__name__}: {err} for {url}; retrying in {delay:.1f}s..."
            )
            time.sleep(delay)

    raise RuntimeError(f"Failed to fetch {url} after {total_attempts} attempts: {last_error}") from last_error


def write_json_atomic(path: str, payload: Any, *, indent: int | None = None) -> None:
    """Write JSON atomically so an interrupted write never corrupts existing data."""
    directory = os.path.dirname(os.path.abspath(path))
    os.makedirs(directory, exist_ok=True)

    fd, tmp_path = tempfile.mkstemp(prefix=".tmp-", suffix=".json", dir=directory)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
            json.dump(payload, tmp_file, indent=indent, ensure_ascii=False)
        os.replace(tmp_path, path)
    except Exception:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise
