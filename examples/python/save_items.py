#!/usr/bin/env python3
"""Submit bibliographic items to Zotero's local Connector endpoint."""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import Any


def load_items(path: str) -> list[dict[str, Any]]:
    with Path(path).open("r", encoding="utf-8") as handle:
        data = json.load(handle)

    if isinstance(data, dict) and isinstance(data.get("items"), list):
        data = data["items"]

    if not isinstance(data, list) or not data:
        raise ValueError("Input must be a non-empty JSON array or an object containing an items array.")

    if not all(isinstance(item, dict) for item in data):
        raise ValueError("Every item must be a JSON object.")

    return data


def save_items(path: str) -> int:
    base_url = os.getenv("ZOTERO_CONNECTOR_URL", "").rstrip("/")
    if not base_url:
        raise ValueError(
            "ZOTERO_CONNECTOR_URL is not set. "
            "Use the local Zotero service address shown in your environment."
        )
    endpoint = f"{base_url}/connector/saveItems"
    payload = {
        "items": load_items(path),
        "uri": "https://example.invalid/import",
        "sessionID": f"academic-research-workflow-{uuid.uuid4()}",
    }

    request = urllib.request.Request(
        endpoint,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-Zotero-Connector-API-Version": "3",
            "Zotero-Allowed-Request": "1",
            "User-Agent": "academic-research-workflow/1.0",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            body = response.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        print(f"Zotero returned HTTP {error.code}: {detail}", file=sys.stderr)
        return 1
    except urllib.error.URLError as error:
        print(
            f"Could not reach Zotero at {endpoint}. "
            f"Confirm that Zotero is running. Details: {error.reason}",
            file=sys.stderr,
        )
        return 1

    print(f"Request accepted with HTTP {response.status}.")
    if body:
        print(body)
    print("Open Zotero and verify the new items, including duplicate detection.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Save bibliographic items through Zotero's local Connector endpoint."
    )
    parser.add_argument("items_json", help="Path to a JSON file containing item objects.")
    args = parser.parse_args()

    try:
        return save_items(args.items_json)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f"Input error: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
