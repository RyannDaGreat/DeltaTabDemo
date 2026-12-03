"""Command. Builds isolated user-study material: downscaled slide images + narration notes, one folder per participant."""
import json, shutil, subprocess
from pathlib import Path
from PIL import Image
here = Path(__file__).parent
root = here.parent.parent
shots = here / "shots_study"
study = here / "study"
material = study / "material"
shutil.rmtree(study, ignore_errors=True)
material.mkdir(parents=True)
for f in sorted(shots.glob("s??.png")):
    Image.open(f).convert("RGB").resize((1280, 720)).save(material / f.name.replace(".png", ".jpg"), quality=88)
slides = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    "import fs from 'fs'; import {parseDeck} from './src/deck.js'; console.log(JSON.stringify(parseDeck(fs.readFileSync('src/deck.dtab','utf8'))))"], cwd=root))
notes = "\n".join(f"Slide {i+1:02d} ({s['title']}): presenter says: {s['note'] or '(nothing extra)'}" for i, s in enumerate(slides))
(material / "notes.txt").write_text(notes + "\n")
print(len(list(material.glob('*.jpg'))), "slides")
