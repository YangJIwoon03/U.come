#!/usr/bin/env python3
"""Deploy SQL migrations via Supabase's HTTPS Management API.

GitHub-hosted runners are IPv4-only, while direct Supabase Postgres
connections commonly require IPv6. The official migrations API avoids
opening a Postgres TCP connection from CI and uses a token with only
Database > Migrations read/write permission.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "supabase" / "migrations"


def request_json(url: str, token: str, method: str = "GET", data: dict | None = None):
    payload = json.dumps(data).encode("utf-8") if data is not None else None
    request = Request(url, data=payload, method=method, headers={
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "Content-Type": "application/json",
        "User-Agent": "Ucome-GitHub-Actions-Supabase-Deploy/1.0",
    })
    try:
        with urlopen(request, timeout=120) as response:
            body = response.read()
            return json.loads(body) if body else None
    except HTTPError as exc:
        # Never print request headers, URL credentials, tokens or SQL.
        detail = exc.read(500).decode("utf-8", "replace")
        raise RuntimeError(f"Supabase migrations API returned HTTP {exc.code}: {detail}") from None
    except URLError as exc:
        raise RuntimeError(f"Supabase migrations API network error: {exc.reason}") from None


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true")
    mode.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    token = os.environ.get("SUPABASE_ACCESS_TOKEN", "")
    project = os.environ.get("SUPABASE_PROJECT_ID", "")
    if not token or not project or not (len(project) == 20 and project.islower() and project.isalpha()):
        raise SystemExit("Supabase token or project reference is missing or invalid.")
    url = f"https://api.supabase.com/v1/projects/{project}/database/migrations"
    existing = request_json(url, token)
    if not isinstance(existing, list):
        raise SystemExit("Supabase migration history was not returned as a list.")
    existing_names = {str(item.get("name", "")) for item in existing if isinstance(item, dict)}
    existing_versions = {str(item.get("version", "")) for item in existing if isinstance(item, dict)}
    files = sorted(MIGRATIONS.glob("*.sql"))
    if not files:
        raise SystemExit("No SQL migrations found.")
    print(f"Supabase project {project}: {len(files)} source migrations; {len(existing)} recorded.")
    for path in files:
        name = path.stem
        version = name.split("_", 1)[0]
        if name in existing_names or version in existing_versions:
            print(f"SKIP already applied: {name}")
            continue
        print(f"{'PLAN' if args.dry_run else 'APPLY'}: {name}")
        if not args.apply:
            continue
        sql = path.read_text(encoding="utf-8")
        if not sql.strip():
            raise SystemExit(f"Empty migration: {path.name}")
        request_json(url, token, method="POST", data={"name": name, "query": sql})
        # Verify the recorded migration before proceeding.
        recorded = request_json(url, token)
        if not isinstance(recorded, list) or not any(
            item.get("name") == name for item in recorded if isinstance(item, dict)
        ):
            raise SystemExit(f"Migration accepted but not visible in history: {name}")
        print(f"APPLIED: {name}")
    print("Migration preview complete." if args.dry_run else "Migration application complete.")


if __name__ == "__main__":
    main()
