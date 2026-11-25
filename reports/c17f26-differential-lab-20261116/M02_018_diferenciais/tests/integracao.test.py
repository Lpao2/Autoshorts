import unittest, tempfile, subprocess, pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]; NAME='mp-m02-diferenciais-v1.js'; DEP='mp-m02-engrenagens-v1.js'
class Integracao(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.motor=pathlib.Path(self.tmp.name);self.dest=self.motor/'canal'/'pecas'/NAME;self.dest.parent.mkdir(parents=True);self.dep=self.dest.parent/DEP
 def run_cmd(self,*flags):return subprocess.run(['python3',str(ROOT/'integrar.py'),'--motor',str(self.motor),*flags],capture_output=True,text=True)
 def test_dry_run(self):self.assertEqual(self.run_cmd().returncode,0);self.assertFalse(self.dest.exists());self.assertFalse(self.dep.exists())
 def test_missing_dep(self):self.assertNotEqual(self.run_cmd('--confirmar').returncode,0);self.assertFalse(self.dest.exists())
 def test_copy_and_repeat(self):
  self.assertEqual(self.run_cmd('--confirmar','--instalar-dependencia').returncode,0);self.assertEqual(self.dest.read_bytes(),(ROOT/'canal'/'pecas'/NAME).read_bytes());self.assertEqual(self.dep.read_bytes(),(ROOT/'dependencias'/DEP).read_bytes());self.assertEqual(self.run_cmd('--confirmar').returncode,0)
 def test_conflict(self):self.dep.write_text('original');self.assertNotEqual(self.run_cmd('--confirmar','--instalar-dependencia').returncode,0);self.assertEqual(self.dep.read_text(),'original');self.assertFalse(self.dest.exists())
 def test_symlink(self):target=self.motor/'original';target.write_text('original');self.dest.symlink_to(target);self.assertNotEqual(self.run_cmd('--confirmar','--instalar-dependencia').returncode,0);self.assertEqual(target.read_text(),'original')
if __name__=='__main__':unittest.main()
