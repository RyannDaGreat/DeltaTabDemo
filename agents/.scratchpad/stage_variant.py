"""Command. Stages a variant of a file (the working copy with some replacements undone) without touching the working copy.
Usage: stage_variant.py <path> <json list of [new, old] pairs>: each `new` text in the working copy becomes `old` in the index."""
import json, subprocess, sys
path, pairs = sys.argv[1], json.loads(sys.argv[2])
text = open(path).read()
for new, old in pairs:
    assert text.count(new) == 1, (text.count(new), new[:60])
    text = text.replace(new, old)
blob = subprocess.run(["git", "hash-object", "-w", "--stdin"], input=text.encode(), capture_output=True, check=True).stdout.decode().strip()
subprocess.run(["git", "update-index", "--cacheinfo", "100644," + blob + "," + path], check=True)
print("staged variant of", path)
