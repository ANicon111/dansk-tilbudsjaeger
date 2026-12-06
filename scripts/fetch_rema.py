import argparse
import os
import sys

from fetch_utils import fetch_json, write_json_atomic

REMA_URL = (
    "https://api.digital.rema1000.dk/api/v3/products"
    "?include=department&sort=department_order&filter[is_advertised]=true&per_page=500"
)


def fetch_rema(output_path: str) -> None:
    print("[rema] Fetching advertised products...")
    data = fetch_json(REMA_URL)
    if not isinstance(data, dict) or not isinstance(data.get("data"), list):
        raise ValueError("Unexpected Rema API payload shape (missing 'data' list)")

    write_json_atomic(output_path, data)
    print(f"[rema] Saved {len(data['data'])} products to {output_path}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch Rema 1000 advertised products.")
    parser.add_argument("-o", "--output", default="data/rema.json", help="Output JSON file path")
    args = parser.parse_args()

    try:
        fetch_rema(args.output)
        return 0
    except Exception as err:
        if os.path.exists(args.output):
            os.remove(args.output)
        print(f"[rema] ERROR: {err}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
