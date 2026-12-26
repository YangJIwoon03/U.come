#!/usr/bin/env python3
"""Smoke-test the published static site and its optional Supabase API."""
import json
import sys
from urllib.parse import urljoin
from urllib.request import Request, urlopen
from urllib.error import URLError


def fetch(url, payload=None, key=None):
    data = json.dumps(payload).encode() if payload is not None else None
    headers = {'Content-Type': 'application/json'} if data else {}
    if key: headers['apikey'] = key
    with urlopen(Request(url, data=data, headers=headers), timeout=12) as r:
        return r.status, r.read()


def main():
    if len(sys.argv) != 2 or not sys.argv[1].startswith('https://'):
        print('Usage: python scripts/check_live_site.py https://OWNER.github.io/English-Pattern-Lab/')
        return 2
    base = sys.argv[1].rstrip('/') + '/'
    for resource in ('index.html', 'assets/app.mjs', 'assets/core.mjs', 'data/sentences/manifest.json'):
        status, raw = fetch(urljoin(base, resource))
        print(f'{status} {resource} ({len(raw)} bytes)')
        if status != 200 or not raw: return 1
    _, raw = fetch(urljoin(base, 'data/sentences/manifest.json'))
    manifest = json.loads(raw)
    count = 0
    for shard in manifest['shards']:
        file = shard['path'].split('/')[-1]
        _, b = fetch(urljoin(base, 'data/sentences/' + file))
        count += len(json.loads(b)['sentences'])
    print('Available learning sentences:', count)
    _, cfg_raw = fetch(urljoin(base, 'config.json'))
    cfg = json.loads(cfg_raw)
    print('Published storage mode:', cfg['mode'])
    if cfg['mode'] == 'supabase':
        api = cfg['supabaseUrl'].rstrip('/') + '/functions/v1/' + cfg['apiFunction']
        _, raw = fetch(api, {'action': 'health'}, cfg['publishableKey'])
        health = json.loads(raw)
        print('Supabase study API:', health)
        if not health.get('ok'): return 1
    else:
        print('NOTE: local mode saves progress only in the current browser.')
    print('PASS published static site checks (not a full browser/end-to-end test)')
    return 0


if __name__ == '__main__':
    try: sys.exit(main())
    except (URLError, OSError, ValueError, KeyError, json.JSONDecodeError) as exc:
        print('FAILED:', exc)
        sys.exit(1)
