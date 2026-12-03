"""Command. Builds the NestedText user-study material: screenshots of the Other languages slides (a01-a11) + the presenter notes."""
import json, shutil, subprocess
from pathlib import Path
from PIL import Image
here = Path(__file__).parent
root = here.parent.parent
study = here / "study_nt"
material = study / "material"
shutil.rmtree(study, ignore_errors=True)
material.mkdir(parents=True)
slides = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    "import fs from 'fs'; import {parseDeck} from './src/deck.js'; console.log(JSON.stringify(parseDeck(fs.readFileSync('src/deck.dtab','utf8'))))"], cwd=root))
appendix = [s for s in slides if s["part"] == "appendix" and s["number"] <= 11]
routes = ["/a%d" % s["number"] for s in appendix]
subprocess.run(["node", "shot_pages.cjs", *routes], cwd=here, check=True)
for s in appendix:
    Image.open(here / "shots_pages" / ("_a%d.png" % s["number"])).convert("RGB").resize((1280, 720)).save(material / ("a%02d.jpg" % s["number"]), quality=88)
notes = "\n".join("Slide a%02d (%s): presenter says: %s" % (s["number"], s["title"], s["note"] or "(nothing extra)") for s in appendix)
(material / "notes.txt").write_text(notes + "\n")
print(len(appendix), "appendix slides")
