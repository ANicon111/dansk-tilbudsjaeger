import argparse
import json
import os
import sys
from collections.abc import Callable

from fetch_coop import fetch_coop
from fetch_lidl import fetch_lidl
from fetch_rema import fetch_rema

FETCHERS: dict[str, tuple[str, Callable[[str], None]]] = {
    "coop": ("coop.json", fetch_coop),
    "lidl": ("lidl.json", fetch_lidl),
    "rema": ("rema.json", fetch_rema),
}


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Run consolidated store data fetchers with independent fault tolerance."
    )
    parser.add_argument(
        "--output-dir",
        default="data",
        help="Directory where JSON output files will be written (default: data)",
    )
    parser.add_argument(
        "--store",
        choices=["all", *FETCHERS.keys()],
        default="all",
        help="Which store fetcher to run (default: all)",
    )
    parser.add_argument(
        "--summary-file",
        default=None,
        help="Optional path to write a JSON run summary (succeeded/failed stores)",
    )
    args = parser.parse_args()

    os.makedirs(args.output_dir, exist_ok=True)
    selected = list(FETCHERS.keys()) if args.store == "all" else [args.store]

    succeeded: list[str] = []
    failed: dict[str, str] = {}

    for name in selected:
        filename, fetcher = FETCHERS[name]
        output_path = os.path.join(args.output_dir, filename)
        try:
            fetcher(output_path)
            succeeded.append(name)
        except Exception as err:
            failed[name] = str(err)
            if os.path.exists(output_path):
                os.remove(output_path)
            print(
                f"[{name}] FAILED (output file removed): {err}",
                file=sys.stderr,
            )

    summary = {"succeeded": succeeded, "failed": failed}
    if args.summary_file:
        with open(args.summary_file, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)

    print(f"Summary: {len(succeeded)} succeeded ({succeeded}), {len(failed)} failed ({list(failed.keys())})")

    if not succeeded:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
