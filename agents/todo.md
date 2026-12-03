# TODO

## Setup (done)
- [x] Dump git repo, `repos/` submodules (dtab, Lab-In-A-Cube, SvelteLib), agents files
- [x] Svelte hello world on Pages: https://ryanndagreat.github.io/DeltaTabDemo/
- [ ] Confirm with user: right Lab-In-A-Cube repo? (picked `Lab-In-A-Cube`)

## Slideshow (talk on 2026-12-04, language seminar)
- [x] Manifest: transcript + design
- [ ] Deps: shiki, shiki-magic-move, deltatab, three, monaco-editor
- [ ] Deck format + `src/deck.dtab` + parser with settings fold
- [ ] Text animation engine: magic move + typing frames + fit-to-pane scale
- [ ] dtab Shiki theme from dtab VS Code colors; JSON highlighting
- [ ] Split panes (SvelteLib SplitPane), animated boundary, right pane top/bottom split
- [ ] three.js scene: HDR env, dice cubes, tween toward parsed state, click JS
- [ ] Narration notes (n), keyboard nav, URL hash, fullscreen
- [ ] Playground (#play) with Monaco
- [ ] Write the full deck per outline
- [ ] Naming smorgasbord for "burrowing" -> agents/naming.md
- [ ] Puppeteer screenshots + VLM check
- [ ] Agentic user study (students, professors, advisor) + quiz; fix deck
- [x] Edit-step animation (person-like), authored zoom, retype for unrelated text, JSON follows steps
- [x] Layout: dtab top-left, scene bottom-left, JSON right
- [x] Story restructure from user study (36 slides)
- [x] Film transitions (move, comments, multiline, cubes) and fix bad motion
- [x] Escaping answer slide ("What can go where")
- [x] Comments section rebuilt (turn lines off first); playground shares the slides' layout
- [x] User study round 2 and fixes
- [x] User study round 3 and fixes
- [ ] Consider a one-page rule table slide (asked by 4 of 6 in round 2)
- [ ] Deploy, open in browser, notify

## 2026-12-04 early morning
- [x] Appendix "Vertical or horizontal" section (vertical, horizontal, between, one-line override) with a meaning-keeping animation (anim restructure)
- [x] Playground inherits the scene pane (lsplit) from the slide it was opened from; "show cube" toggle next to "show spaces"; checkboxes in theme
- [x] Appendix slide showing the deck's own dtab source (recursive: the slide shows its own entry)
- [x] Lists intro: show shopping item1/item2/item3 first, then turn the names into commas (the transition that leads into lists)
- [x] Cube label floats above the cube in 3D, multiline (user #55)
- [x] Top bar left: View all slides / Enter playground buttons (user #56)
- [x] Edit slides permanently: save links a file that autosaves, open loads one (user #57)
- [x] Slide: dtab has four special characters vs JSON and YAML (user #58)
- [x] Special characters slide moved into the motivation, slide 3 (user #59)
- [x] Show the whole deck.dtab and scroll through it; scroll as a slide setting (user #60)
- [x] Lists can hold dictionaries slide, milk with a brand (user #61)
- [x] Undo/redo in the playground editor (user #63)
- [ ] Slide 30 -> 31: snap, or a fresh keyless line? waiting on user (#62)
- [x] Real editor in the playground: CodeMirror, Cmd+[ ] indent (user #64)
- [x] Equivalent forms at the end of Vertical and horizontal (user #65)
- [x] Shift+Left/Right flick with no animation (user #66)
- [x] Valid JavaScript in The whole language; items separated (users #67-69)
- [x] Multiple cursors in the editor, incl. Alt+drag columns (user #70)
- [x] Retype keeps the shared start (user #71; confirm this is what was meant)
- [x] Friendly hello label slide; tall labels stay inside the pane (user #72)
- [x] Appendix: How to break dtab (user #73)
- [x] Text below an opened line glides down, 34 -> 35 (user #74)
- [x] Syntax highlighting checkbox, deck setting highlight (user #75)
- [x] Use it: blank line between the halves (user #76)
- [x] Right pane language menu in the hover bar, slides set preview (user #77)
- [x] NestedText: preview language, appendix slides, story from a user study (users #78-80)
- [x] Top bar no longer overlaps the title: navigation left, view right (user #81)
- [x] Special characters: space, enter, tab in each list; the user's version (users #82-86)
- [x] TOML row on the special characters slide (user #87)
- [x] Language menu opens on click (user #88)
- [x] Spaces after commas slide 53; comma line breaks and the comma-before-value trap in the appendix (users #89-90)
- [ ] Optional: line-by-line dtab -> NestedText translator, so "Files that stack" shows the Duplicate key error on screen
