"""Build the mobile panel and embed its compressed files in ESP32 flash."""
import gzip
import json
from pathlib import Path
import os
import shutil
import subprocess

Import("env")  # provided by PlatformIO / SCons

software = Path(env.subst("$PROJECT_DIR")).resolve().parent / "software"
build = Path(env.subst("$BUILD_DIR")).resolve()
dist = build / "panel"
password = os.environ.get("BALLOONE_WIFI_PASSWORD", "")
if password and not (8 <= len(password) <= 63 and all(32 <= ord(ch) <= 126 for ch in password)):
    raise ValueError("Escolha uma senha de 8 a 63 caracteres, sem acentos.")
npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
if not npm:
    raise RuntimeError("Instale Node.js e npm para compilar o painel do Balloone.")
if not (software / "node_modules" / "vite").is_dir():
    subprocess.run([npm, "ci"], cwd=software, check=True)
subprocess.run([npm, "exec", "--", "vite", "build", "--outDir", str(dist), "--emptyOutDir"],
               cwd=software, env={**os.environ, "BALLOONE_HARDWARE": "1"}, check=True)

types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css",
         ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
         ".woff2": "font/woff2"}
lines = ["#pragma once", "namespace panel {",
         "static const char wifiPassword[] = {" + ",".join(str(n) for n in (*password.encode("ascii"), 0)) + "};",
         "struct Asset { const char* path; const char* mime; const unsigned char* data; size_t size; };"]
entries = []
for path in sorted(dist.rglob("*")):
    if not path.is_file():
        continue
    name = "asset" + str(len(entries))
    content = gzip.compress(path.read_bytes(), mtime=0)
    lines.append("static const unsigned char " + name + "[] = {")
    for start in range(0, len(content), 32):
        lines.append(",".join(map(str, content[start:start + 32])) + ",")
    lines.append("};")
    url = "/" if path == dist / "index.html" else "/" + path.relative_to(dist).as_posix()
    mime = types.get(path.suffix, "application/octet-stream")
    entries.append("{" + json.dumps(url) + "," + json.dumps(mime) + "," + name + ",sizeof(" + name + ")},")
lines.extend(["static const Asset assets[] = {", *entries, "};", "}"])
header = build / "panel_assets.h"
source = "\n".join(lines) + "\n"
if not header.exists() or header.read_text() != source:
    header.write_text(source)
env.Append(CPPPATH=[str(build)])
