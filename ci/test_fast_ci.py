import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]

class FastRouting(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.git('init', '-q')
        self.git('config', 'user.name', 'Fixture')
        self.git('config', 'user.email', 'fixture@example.invalid')
        (self.root / 'README.md').write_text('old\n')
        (self.root / 'source.ts').write_text('const a = 1;\n')
        self.git('add', '.')
        self.git('commit', '-qm', 'base')
        self.base = self.git('rev-parse', 'HEAD').strip()

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.root, text=True)

    def route(self):
        self.git('add', '-A')
        self.git('commit', '-qm', 'candidate')
        head = self.git('rev-parse', 'HEAD').strip()
        output = self.root / 'output'
        env = dict(os.environ, GITHUB_OUTPUT=str(output))
        run = subprocess.run(['python3', str(ROOT/'ci/fast-ci.py'), self.base, head,
                              str(ROOT/'tools/docs_ci.py')], cwd=self.root, env=env,
                             capture_output=True, text=True)
        return run, output.read_text() if output.exists() else ''

    def test_prose_only_skips_build(self):
        (self.root/'README.md').write_text('new\n')
        run, out = self.route()
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn('build=false', out)

    def test_mixed_unknown_and_deletion_require_build(self):
        (self.root/'README.md').write_text('new\n')
        (self.root/'source.ts').unlink()
        (self.root/'mystery.zzz').write_text('anything\n')
        run, out = self.route()
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn('build=true', out)

    def test_rename_from_source_to_prose_requires_build(self):
        (self.root/'source.ts').rename(self.root/'source.md')
        run, out = self.route()
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn('build=true', out)

    def test_invalid_json_fails(self):
        (self.root/'fixture.json').write_text('{invalid\n')
        run, _ = self.route()
        self.assertNotEqual(run.returncode, 0)

    def test_new_malformed_synthetic_xml_fails(self):
        (self.root/'demo-files').mkdir()
        (self.root/'demo-files/new.xml').write_text('<broken>')
        run, _ = self.route()
        self.assertNotEqual(run.returncode, 0)

    def test_known_negative_demo_xml_is_admitted_to_fixture_tests(self):
        path = self.root/'demo-files/pain-001-v3/negative/iso.well-formed.xml'
        path.parent.mkdir(parents=True)
        path.write_text('<broken>')
        run, out = self.route()
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn('fixtures=true', out)

    def test_archived_stress_fixture_preserves_exact_bytes(self):
        import hashlib
        import json
        path = self.root/'regression-fixtures/hnb-validator-stress-files'
        path.mkdir(parents=True)
        source = b'<broken>'
        (path/'negative.xml').write_bytes(source)
        (path/'manifest.json').write_text(json.dumps([{'name': 'negative.xml', 'sha256': hashlib.sha256(source).hexdigest()}]))
        run, out = self.route()
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn('stress=true', out)
        (path/'negative.xml').write_bytes(b'<different>')
        run, _ = self.route()
        self.assertNotEqual(run.returncode, 0)

    def test_prose_in_ci_does_not_run_control_tests(self):
        (self.root/'ci').mkdir()
        (self.root/'ci/notes.md').write_text('notes\n')
        run, out = self.route()
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn('build=false', out)
        self.assertIn('control=false', out)

if __name__ == '__main__':
    unittest.main()
