import argparse
import os
import sys

from fetch_utils import fetch_json, write_json_atomic

CHAINS_URL = "https://api.coopdk.lobyco.net/store/mobile-app/v3/chains"
CATALOGS_URL = "https://api.coopdk.lobyco.net/leaflets/v1/catalogs"


def fetch_coop(output_path: str) -> None:
    print("[coop] Fetching chains...")
    chains = fetch_json(CHAINS_URL)
    if not isinstance(chains, list):
        raise ValueError(f"Unexpected chains payload type: {type(chains).__name__}")

    print("[coop] Fetching catalogs...")
    catalogs = fetch_json(CATALOGS_URL)
    if not isinstance(catalogs, list):
        raise ValueError(f"Unexpected catalogs payload type: {type(catalogs).__name__}")

    write_json_atomic(output_path, {"chains": chains, "catalogs": catalogs})
    print(f"[coop] Saved {len(chains)} chains and {len(catalogs)} catalogs to {output_path}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch Coop chains and leaflet catalogs.")
    parser.add_argument("-o", "--output", default="data/coop.json", help="Output JSON file path")
    args = parser.parse_args()

    try:
        fetch_coop(args.output)
        return 0
    except Exception as err:
        if os.path.exists(args.output):
            os.remove(args.output)
        print(f"[coop] ERROR: {err}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
