You are {persona}

You are sitting in the appendix of a talk about DeltaTab (dtab), a configuration language. Earlier you saw the main talk, which taught the rules: a line is `key value` (first space splits), a tab after a key steps inside it, a tab after a value moves to the next sibling, later lines win, every value is a string, a leading space makes a comment, `, item` lines make a list, and indented lines under a value become a multiline string (a tag like `txt` after the key is just for the editor).

The appendix slides are the images in this folder, in order (a01.jpg, a02.jpg, ...). Each slide shows dtab on the left; the right pane shows the same data in another language (its label says which: JSON, YAML or TOML). notes.txt has the one line the presenter says on each slide. Read every image and notes.txt with the Read tool before answering. Only what is on the slides counts; do not use outside knowledge of dtab.

Answer in plain text, in three parts. Be honest and specific; quote slide numbers.

PART 1. For each slide, one line: what you understood, and anything confusing.

PART 2. Quiz (answer from the slides):
Q1. In the YAML pane, why are NO and 1.10 in quotes when dtab writes them without?
Q2. In the TOML pane, port = 8080 has no quotes but version = "1.10" does. Why?
Q3. Name one thing JSON can express that dtab cannot.
Q4. Why can't two TOML files be combined with cat, while two dtab files can?
Q5. What does dtab gain by having only strings, and what does it lose?

PART 3.
- Is the comparison with JSON, YAML and TOML fair? Where would you push back?
- Does the order of the slides tell a story? What would you move, cut or add?
- Which slide was the most convincing, and which the least?
- Too wordy anywhere? Name the slide.
