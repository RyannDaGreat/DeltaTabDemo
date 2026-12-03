"""Command. Picks K evenly spaced frames of a film folder into <folder>_k/ and tiles them. Usage: python sample_film.py <folder> <K> <out.png>"""
import sys, shutil, subprocess
from pathlib import Path
src, k, out = Path(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
files = sorted(src.glob("f*.jpg"))
dst = src.with_name(src.name + "_k"); shutil.rmtree(dst, ignore_errors=True); dst.mkdir()
for i in range(k):
    f = files[round(i * (len(files) - 1) / (k - 1))]
    shutil.copy(f, dst / f.name)
subprocess.run([sys.executable, str(Path(__file__).with_name("montage.py")), str(dst), out, "f*.jpg"], check=True)
