#!/usr/bin/env python3
"""Build the public-only GitHub Pages site (never publish server code)."""
from __future__ import annotations
import json
import os
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'frontend'
TARGET = ROOT / 'dist' / 'site'


def build_site(*, source=SOURCE, target=TARGET, url=None, publishable_key=None, news_api_url=None):
    url = (os.getenv('EPL_SUPABASE_URL', '') if url is None else url).strip()
    publishable_key = (os.getenv('EPL_SUPABASE_PUBLISHABLE_KEY', '') if publishable_key is None else publishable_key).strip()
    news_api_url = (os.getenv('EPL_NEWS_API_URL', '') if news_api_url is None else news_api_url).strip()
    if bool(url) != bool(publishable_key):
        raise ValueError('Supabase URL and publishable key must both be set, or both be empty.')
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(source, target, ignore=shutil.ignore_patterns('tests', 'README.md', '.DS_Store', '*.map'))
    if url:
        if not url.startswith('https://') or not url.endswith('.supabase.co') or ' ' in url:
            raise ValueError('Supabase URL must be https://<project-ref>.supabase.co')
        if not (publishable_key.startswith('sb_publishable_') or publishable_key.startswith('eyJ')):
            raise ValueError('Only the browser-safe publishable or legacy anon key is permitted.')
        cfg = {'mode': 'supabase', 'supabaseUrl': url, 'publishableKey': publishable_key, 'apiFunction': 'study-api'}
    else:
        cfg = {'mode': 'local', 'supabaseUrl': '', 'publishableKey': '', 'apiFunction': 'study-api'}
    if news_api_url and not (news_api_url.startswith('https://') and
        '.supabase.co/functions/v1/' in news_api_url and
        ' ' not in news_api_url and 'sb_secret_' not in news_api_url):
        raise ValueError('News API must use a public Supabase Edge Function HTTPS URL.')
    cfg['newsApiUrl'] = news_api_url
    (target / 'config.json').write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (target / '.nojekyll').write_text('', encoding='utf-8')
    assert (target / 'index.html').exists()
    assert (target / 'data' / 'sentences' / 'manifest.json').exists()
    assert not (target / 'supabase').exists()
    print(f'GitHub Pages static site built: {target} [mode={cfg["mode"]}]')
    return target


if __name__ == '__main__':
    build_site()
