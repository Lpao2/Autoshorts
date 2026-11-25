import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
import io
import struct
import wave

SPEC = importlib.util.spec_from_file_location('benchmark', Path(__file__).with_name('benchmark.py'))
b = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(b)

class HarnessTests(unittest.TestCase):
    def test_integrity(self):
        self.assertEqual(len(b.integrity()), 4)
        self.assertTrue(all(row['words_exact'] for row in b.integrity()))
        self.assertEqual(' '.join(b.INPUTS[:2]), b.CANON[0])

    def test_exact_unicode_and_order(self):
        self.assertNotEqual(b.words('água'), b.words('agua'))
        self.assertNotEqual(b.words('mais torque'), b.words('torque mais'))
        self.assertNotEqual(b.words('não gira'), b.words('gira'))
        self.assertEqual(b.words('água, torque.'), ['água','torque'])

    def test_only_punctuation_changes(self):
        self.assertEqual(b.INPUTS[4].replace('. mas', ', mas'), b.CANON[1])

    def test_budget(self):
        self.assertEqual(len(b.INPUTS), 5)

    def test_measures_known_silence_without_disk(self):
        buffer = io.BytesIO()
        with wave.open(buffer, 'wb') as f:
            f.setnchannels(1)
            f.setsampwidth(2)
            f.setframerate(10000)
            f.writeframes(struct.pack('<h', 8000)*1000 + b'\0\0'*2000 + struct.pack('<h', 8000)*1000)
        data = buffer.getvalue()
        class MemoryPath:
            def read_bytes(self): return data
        reader = wave.open(io.BytesIO(data), 'rb')
        with patch.object(b.wave, 'open', return_value=reader):
            m = b.measure(MemoryPath())
        self.assertAlmostEqual(m['duration_s'], .4)
        self.assertEqual(len(m['pauses']), 1)
        self.assertAlmostEqual(m['pauses'][0]['duration_ms'], 200)
        self.assertFalse(m['pauses'][0]['edge'])

    def test_refuses_external_output(self):
        with self.assertRaises(ValueError):
            b.run(Path('/tmp/unauthorized-listening'), False)

    def test_refuses_harness_root(self):
        with self.assertRaises(ValueError):
            b.run(Path(__file__).parent, False)

if __name__ == '__main__':
    unittest.main()
