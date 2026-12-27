"""Checks for deployable static site and SQL migration package."""
from pathlib import Path
import json
import os
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_static_site import build_site


class DeploymentTests(unittest.TestCase):
    def test_local_build_excludes_server_and_private_files(self):
        with tempfile.TemporaryDirectory() as d:
            dest = Path(d) / 'site'
            build_site(target=dest, url='', publishable_key='')
            self.assertEqual(json.loads((dest / 'config.json').read_text())['mode'], 'local')
            self.assertTrue((dest / 'assets' / 'app.mjs').exists())
            self.assertTrue((dest / 'data' / 'sentences' / 'manifest.json').exists())
            self.assertFalse((dest / 'tests').exists())
            self.assertFalse((dest / 'supabase').exists())
            self.assertFalse((dest / 'README.md').exists())

    def test_cloud_build_has_public_key_and_no_private_secrets(self):
        with tempfile.TemporaryDirectory() as d:
            dest = Path(d) / 'site'
            build_site(target=dest, url='https://example.supabase.co', publishable_key='sb_publishable_public_example')
            config = json.loads((dest / 'config.json').read_text())
            self.assertEqual(config['mode'], 'supabase')
            self.assertEqual(config['publishableKey'], 'sb_publishable_public_example')
            self.assertNotIn('service_role', (dest / 'config.json').read_text())

    def test_secret_key_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError):
                build_site(target=Path(d) / 'site', url='https://example.supabase.co', publishable_key='sb_secret_do_not_publish')
            with self.assertRaises(ValueError):
                build_site(target=Path(d) / 'site', url='https://example.supabase.co', publishable_key='')

    def test_db_migrations_are_numbered_and_ordered(self):
        migrations = sorted((ROOT / 'supabase' / 'migrations').glob('*.sql'))
        self.assertGreaterEqual(len(migrations), 5)
        self.assertTrue(all(f.name[:14].isdigit() for f in migrations))
        self.assertIn('CREATE TABLE IF NOT EXISTS public.app_users', migrations[0].read_text())
        self.assertIn('collocation_words', migrations[1].read_text())
        self.assertIn('epl_save_profile', migrations[2].read_text())
        self.assertIn('GRANT SELECT', migrations[3].read_text())
        self.assertIn('permission', migrations[-1].read_text())

    def test_workflows_have_necessary_permissions_and_scope(self):
        pages = (ROOT / '.github' / 'workflows' / 'deploy-pages.yml').read_text()
        backend = (ROOT / '.github' / 'workflows' / 'deploy-supabase.yml').read_text()
        self.assertIn('pages: write', pages)
        self.assertIn('path: dist/site', pages)
        self.assertIn('workflow_dispatch', backend)
        self.assertNotIn('push:', backend)
        # CI runners lack IPv6 connectivity to direct Postgres; use official HTTPS migrations API.
        self.assertIn('python3 scripts/deploy_supabase_migrations.py --apply', backend)
        self.assertTrue((ROOT / 'scripts' / 'deploy_supabase_migrations.py').exists())
        self.assertIn('supabase/setup-cli@v3', backend)
        self.assertIn('bbewoaqalroekqywnuqc', backend)
        self.assertIn('supabase secrets set', backend)
        self.assertIn('GUARDIAN_API_KEY=$GUARDIAN_API_KEY', backend)
        self.assertIn('--no-verify-jwt --yes', backend)


if __name__ == '__main__': unittest.main()
