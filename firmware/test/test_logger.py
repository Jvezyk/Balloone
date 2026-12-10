import os
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROGRAM = ROOT / ".pio" / "build" / "native" / (
    "program.exe" if os.name == "nt" else "program"
)


class TestLogger(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not PROGRAM.is_file():
            raise FileNotFoundError(f"Compile o diagnóstico nativo primeiro: {PROGRAM}")
        cls.result = subprocess.run(
            [str(PROGRAM)],
            capture_output=True,
            text=True,
            timeout=10,
            encoding="utf-8"
        )

    def test_exit_code(self):
        self.assertEqual(self.result.returncode, 0)

    def test_info(self):
        self.assertIn("[INFO] Balloone - Grupo 2", self.result.stdout.splitlines())
        self.assertIn("[INFO] Ambiente de teste local", self.result.stdout.splitlines())

    def test_success(self):
        self.assertIn("[OK] Teste de informacao", self.result.stdout.splitlines())

    def test_warning(self):
        self.assertIn("[WARN] Aviso simulado", self.result.stdout.splitlines())

    def test_error(self):
        self.assertIn("[ERROR] Erro simulado para teste de logs", self.result.stderr.splitlines())

    def test_stdout_order(self):
        self.assertEqual(self.result.stdout.splitlines(), [
            "[INFO] Balloone - Grupo 2",
            "[INFO] Ambiente de teste local",
            "[OK] Teste de informacao",
            "[WARN] Aviso simulado",
            "[INFO] ",
            "[INFO] Caracteres especiais: [] {} !? %"
        ])

    def test_empty_message(self):
        self.assertIn("[INFO] ", self.result.stdout.splitlines())

    def test_special_characters(self):
        self.assertIn("[INFO] Caracteres especiais: [] {} !? %", self.result.stdout.splitlines())

    def test_stderr_only_error(self):
        self.assertEqual(self.result.stderr.splitlines(), [
            "[ERROR] Erro simulado para teste de logs"
        ])

    def test_stream_separation(self):
        self.assertNotIn("[ERROR]", self.result.stdout)
        for level in ("[INFO]", "[OK]", "[WARN]"):
            self.assertNotIn(level, self.result.stderr)


if __name__ == "__main__":
    unittest.main(verbosity=2)
