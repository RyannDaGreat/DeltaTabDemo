"""Command. Applies the round-2 user-study fixes to src/deck.dtab (one-off edit)."""
from pathlib import Path

DECK = Path(__file__).parent.parent.parent / "src" / "deck.dtab"
T = "\t"


def slide_bounds(text, title):
    """Pure function. (start, end) of the slide entry with this title, from its `,` line to the next one."""
    start = text.index(T + ",\n" + T * 2 + "title " + title + "\n")
    end = text.find("\n" + T + ",\n", start + 1)
    return start, (end + 1 if end != -1 else len(text))


def entry(title, note, settings, lines):
    """Pure function. One slide entry; `lines` use → for tabs."""
    head = T + ",\n" + T * 2 + "title " + title + "\n" + T * 2 + "note " + note + "\n"
    body = "".join(T * 3 + l.replace("→", T) + "\n" for l in lines)
    return head + "".join(T * 2 + s + "\n" for s in settings) + T * 2 + "dtab dtab\n" + body


def replace_once(text, old, new):
    """Pure function. Replaces exactly one occurrence; fails loudly otherwise."""
    assert text.count(old) == 1, (text.count(old), old)
    return text.replace(old, new)


text = DECK.read_text()

# Captions the study found wrong or missing.
text = replace_once(text, "note The first space splits the key from the value. The rest of the line, spaces and all, is the value.",
                    "note The first space splits the key from the value. The value runs to the end of the line, or to the next tab, spaces and all.")
text = replace_once(text, "note After a key and its value, the next entry is a sibling. So x, y and z all land in position.",
                    "note A tab after a key steps inside it. A tab after a value moves on to the next sibling. So x, y and z all land in position.")
text = replace_once(text, "note Turn off position alone and x and y stay on. They now belong to cube, the last line above them that is still on.",
                    "note Turn off position alone and x and y stay on. With position gone, they land in its parent: cube.")

# What can go where: right after "One type: string".
_, end = slide_bounds(text, "One type: string")
text = text[:end] + entry("What can go where",
    "Keys are names: letters, digits and _ . - / ? but no spaces. Values run to the end of the line, commas and spaces included.",
    ["anim edit"], ["first_name Bob", "greeting Hello, world", "ready? yes"]) + text[end:]
start, end = slide_bounds(text, "A key alone is a dictionary")
text = text[:start] + replace_once(text[start:end], T * 2 + "anim edit\n", "") + text[end:]  # inherits edit now

# Code in strings moves after the cube exists (user spec: multiline came after the first cube; 5 of 6 participants agreed).
for title in ["Strings can hold code", "Multiline strings", "The tag is for your editor", "Any language", "Click it"]:
    start, end = slide_bounds(text, title)
    text = text[:start] + text[end:]

start, end = slide_bounds(text, "Let's make it physical")
text = text[:start] + entry("Let's make it physical",
    "Your program decides what the strings mean. So here is a program: a small 3D app that reads this JSON. Each top-level key is a cube.",
    ["spaces hide", "lsplit .5", "json compact", "zoom 1.5", "jsonzoom 1.3"], ["cube1"]) + text[end:]
text = replace_once(text, "note Any CSS color name.", "note color means something to this app, not to dtab. It takes any CSS color name.")
start, end = slide_bounds(text, "Position")
text = text[:start] + text[start:end].replace(T * 2 + "dtab dtab\n", T * 2 + "note The app turns the strings \"1\" and \".5\" into numbers.\n" + T * 2 + "dtab dtab\n") + text[end:]
text = replace_once(text, "note In degrees.", "note In degrees, because this app says so.")

CUBE = ["cube1→color tomato", "cube1→position→x 1→y .5", "cube1→rotation→x 30→y 45"]
BODY = ["→cube.emitParticles()", "→await cube.sleep(0.5)", "→cube.spin()"]
code_slides = (
    entry("Strings can hold code", "click is just a string. This app runs it as JavaScript when you click the cube. Code in a config runs only if the app chooses to.",
          ["anim edit"], CUBE + ["cube1→click cube.spin()"])
    + entry("Multiline strings", "A string can't have children, so lines indented under it become its text. It is also the only way to put a tab in a value.",
            ["jsonzoom 1.1"], CUBE + ["cube1→click js"] + BODY)
    + entry("The tag is for your editor", "Change js to txt: the highlighting goes away and the JSON stays the same. The tag is not data.",
            [], CUBE + ["cube1→click txt"] + BODY)
    + entry("Any language", "Each block highlights in its own language. This app ignores keys it doesn't know.",
            ["zoom 1.2", "jsonzoom .9"], CUBE + ["cube1→click js"] + BODY
            + ["cube1→report python", "→for side in range(6):", "→→print(side + 1)", "cube1→query sql", "→SELECT color FROM cubes"])
)
_, end = slide_bounds(text, "Rotation")
text = text[:end] + code_slides + text[end:]
start, end = slide_bounds(text, "Four cubes")
text = text[:start] + text[start:end].replace(T * 2 + "dtab dtab\n", T * 2 + "zoom 1.3\n" + T * 2 + "jsonzoom 1.1\n" + T * 2 + "dtab dtab\n", 1) + text[end:]

# Fan-out in two steps: names first, then the last key.
ALIGNED = ["cube1→color tomato→→position→x -1→y  .7", "cube2→color seagreen→→position→x  1→y  .7",
           "cube3→color mediumpurple→position→x -1→y -.9", "cube4→color gold→→→position→x  1→y -.9"]
start, end = slide_bounds(text, "Commas fan out")
text = text[:start] + entry("Commas fan out", "A comma in a path writes under each name. One line sizes all four cubes.",
                            ["anim type"], ALIGNED + ["cube1,cube2,cube3,cube4→size→x .5→y .5→z .5"]) \
    + entry("Commas in the last key too", "x,y,z .5 sets all three at once. One line, twelve values.",
            ["anim edit"], ALIGNED + ["cube1,cube2,cube3,cube4→size→x,y,z .5"]) + text[end:]

DECK.write_text(text)
print("deck updated")
