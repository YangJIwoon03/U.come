"""Static integration checks: news is live-code, but article reuse requires server permission."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
import json
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from build_static_site import build_site

class NewsIntegrationTest(unittest.TestCase):
    def test_news_bundle_is_public_and_server_api_key_is_not(self):
        with TemporaryDirectory() as d:
            out=build_site(target=Path(d)/'site',news_api_url='https://bbewoaqalroekqywnuqc.supabase.co/functions/v1/guardian-news')
            self.assertTrue((out/'assets/news.mjs').exists())
            self.assertTrue((out/'assets/news-client.mjs').exists())
            cfg=json.loads((out/'config.json').read_text())
            self.assertIn('/functions/v1/guardian-news',cfg['newsApiUrl'])
            self.assertNotIn('GUARDIAN_API_KEY',json.dumps(cfg))
            self.assertFalse((out/'supabase').exists())

    def test_guardian_proxy_does_not_keep_original_article_body(self):
        backend=(ROOT/'supabase/functions/guardian-news/index.ts').read_text()
        self.assertIn('GUARDIAN_API_KEY',backend)
        self.assertIn("GUARDIAN_FULLTEXT_APPROVED",backend)
        self.assertIn("GUARDIAN_CONTEXT_ANALYSIS_APPROVED",backend)
        self.assertIn("'Cache-Control':'private, no-store",backend)
        self.assertIn('cutoffMs',backend)
        self.assertNotIn('supabase.from',backend)

    def test_reader_does_not_auto_save_clicked_word(self):
        app=(ROOT/'frontend/assets/app.mjs').read_text()
        self.assertIn('news-note-toggle',app)
        self.assertIn('profile.starredNewsWords.push(item)',app)
        self.assertIn('news-grid-card',app)
        self.assertIn('news-complete',app)
        self.assertIn("news-word-form",app)

    def test_new_api_deploy_is_explicit(self):
        action=(ROOT/'.github/workflows/deploy-supabase.yml').read_text()
        self.assertIn('supabase functions deploy guardian-news',action)
        self.assertIn('workflow_dispatch',action)
        self.assertNotIn('push:',action)

if __name__=='__main__':unittest.main()
