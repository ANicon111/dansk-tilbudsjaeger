import argparse
import os
import sys
from datetime import datetime, timezone

from fetch_utils import fetch_json, write_json_atomic

BASE_URL = "https://digital-leaflet.lidlplus.com/api/v1/DK"


def fetch_lidl(output_path: str) -> None:
    print("[lidl] Fetching campaign groups...")
    campaign_groups = fetch_json(f"{BASE_URL}/campaignGroups")
    if not isinstance(campaign_groups, dict):
        raise ValueError(
            f"Unexpected campaignGroups payload type: {type(campaign_groups).__name__}"
        )

    campaigns: dict[str, object] = {}
    groups = campaign_groups.get("groups", [])
    total_campaigns = 0
    failed_campaigns = 0

    for week in groups:
        for campaign in week.get("campaigns", []):
            campaign_id = campaign.get("id")
            if not campaign_id:
                continue
            total_campaigns += 1
            title = campaign.get("title", "")
            print(f"[lidl] Fetching campaign: {title} ({campaign_id})")

            try:
                raw_campaign_data = fetch_json(f"{BASE_URL}/campaigns/{campaign_id}")
                campaigns[campaign_id] = raw_campaign_data
            except Exception as err:
                failed_campaigns += 1
                print(
                    f"[lidl] WARNING: Failed to fetch campaign {campaign_id}: {err}",
                    file=sys.stderr,
                )

    if total_campaigns > 0 and not campaigns:
        raise RuntimeError(f"All {total_campaigns} Lidl campaign requests failed")

    raw_output = {
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "campaignGroups": campaign_groups,
        "campaigns": campaigns,
    }

    write_json_atomic(output_path, raw_output, indent=2)
    print(
        f"[lidl] Saved {len(campaigns)}/{total_campaigns} campaigns "
        f"({failed_campaigns} failed) to {output_path}"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch Lidl digital leaflet campaigns.")
    parser.add_argument("-o", "--output", default="data/lidl.json", help="Output JSON file path")
    args = parser.parse_args()

    try:
        fetch_lidl(args.output)
        return 0
    except Exception as err:
        if os.path.exists(args.output):
            os.remove(args.output)
        print(f"[lidl] ERROR: {err}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
