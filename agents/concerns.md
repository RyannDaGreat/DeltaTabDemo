# Concerns (append-only)

## 2026-12-03
- Lab-In-A-Cube name is ambiguous: five candidates on GitHub. Picked `Lab-In-A-Cube` (public, has a description, 2019). `Lab-In-A-Cube-New` (private, 2023) is newer. Asked the user.
- DeltaTab repo is named `dtab` on GitHub.
- Lab-In-A-Cube commits `node_modules/` upstream; the clone is large. Left as is (submodule).
- SvelteLib was cloned for reference into `agents/.scratchpad/sveltelib/` (gitignored). Its Pages workflow lives on the `powerrp` branch.
- User asked to put SvelteLib in `repos/` too; moved it there as a submodule and deleted the scratchpad copy.

## 2026-12-03, slideshow build (~1:00-2:00 AM EST)
- No research frenzy: shiki-magic-move already does token-level code morphs, ships Svelte bindings, and accepts TextMate grammars. The user said doing it ourselves is fine.
- **Tabs inside inline-block tokens**: magic move renders each token as `display:inline-block`, so a raw tab aligns to the token, not the line. Fix: `markWhitespace` expands tabs to line-relative tab stops after key matching (matching uses source offsets, so expansion must come after).
- **Shiki colors are uppercase hex** (`#5FD7FF`); comparing to theme constants needs lowercase. Also a closing-quote token sits between a JSON key and its colon. Both broke container-key recoloring until fixed.
- **Space glyphs inside values** (`Bob·Smith`) were noise. Rule now: only whitespace that is its own token (the key/value separator, a comment's leading space) gets dots.
- **Typing stuck mid-word** in headless screenshots: per-frame `setTimeout` typing was slow under software WebGL, and an interrupted typing restarted from stale text on the next slide (three slides all froze at the same character). Fix: typing is driven by elapsed time, capped at 2.5 s, and an interrupted typing snaps to its end. Going backwards always uses move (presenter wants fast backtracking).
- **Tiny JSON** on scene slides (pane is half height) and multiline slides (one long `\n`-escaped line). Added `json compact` setting (Prettier-style width budget) and a wider JSON pane on multiline slides.
- **Studio HDR background was flat white**, clashing with the dark page; AgX tone mapping washed out colors. Now background intensity 0.08 for studio, Neutral tone mapping, camera closer.
- Adobe Fonts subsets in `RyannDaGreat/PrivateFonts` are previews (incomplete glyphs) from a licensed source; not shipped on a public site. Jost + Commit Mono instead.
- `deck_source.txt` (→ for tabs) was a temporary authoring aid; deleted so `src/deck.dtab` is the single source.

## 2026-12-03, motion and story (~afternoon EST)
- **`age 24` flew across the pane** (user #10): one global magic-move morph with `enhanceMatching` paired tokens by text anywhere. Fixed with `editSteps` (one line per step, top to bottom) and enhanceMatching off.
- **Text zoomed and recentered during every edit** (user #12): auto-fit scale plus centering recomputed per text, so each step moved everything. Replaced with an authored `zoom` per slide, a top-left anchor, a zoom applied only after the edit, and scrolling for tall text.
- **JSON ghost overlap**: magic move's leave fade runs the full duration while moves start at 0.45, so a leaving `"Bob Smith"` sat under the arriving `"age"`. Leave fades now last 0.45 of the duration (delayLeave 0) and enters come after the moves.
- **A retype transition snapped to its end at once**: Svelte 5 effects track every state read synchronously inside called functions. `transition()` read state, the effect re-ran, and the second call snapped the pending target. Fixed with `untrack` around the call. Lesson: calling an async command from `$effect` needs `untrack`.
- **JSON reflowed to the next slide's layout with the old data**: `lastGood` was updated in an `$effect` (async) while `jsonCompact` was set synchronously. They are now set together in `onDtabSettle`.
- **User study (6 Haiku participants, screenshots only)**: every participant flagged the same repeats (vertical/horizontal shown 4 times, tags slide twice, cubes 35/36), illegible JSON on scene slides, slide 7 silently overwriting `age` while slide 28 said "no silent overrides", and no "why not YAML/TOML". Quiz: the undergrad got all 7 right (Q2 verified by hand). Open questions they shared: escaping (a leading space, a comma or a tab in a value), a formal grammar, the trust model for click JS. Deck changes made: cut the repeats, added a "Why another config language?" slide, "Later lines win" (deltas replace strings) before "Shapes can't change", a "Use it" slide (pip/npm loading), a hook at the start that the deck returns to, and the multiline note now says that is how a value holds a tab. Not yet addressed in slides: a formal grammar and escaping of a leading space or comma (needs checking against the dtab spec first).
- **Tab/space glyphs jumped during moves**: first suspect was our `.ws-tab { transition: color }` rule (removed; it did override magic move's transition). The real cause, found by sampling token positions every few ms: magic move's `applyElementStyle` does `el.className = item + htmlClass` *after* adding the move class, so any token with `htmlClass` loses its move transition and teleports. Whitespace glyphs now carry their color as `htmlStyle: {color: var(--ws-tab-color)}` instead of a class. Lesson: don't use magic move's `htmlClass` on tokens that should move.

## 2026-12-03, user study round 2 (~evening EST)
- **My screenshots were wrong, not the slides** (slides 9, 29, 35): shoot.cjs waited a fixed 1.4 s, but long edit sequences take up to 2.6 s, so participants judged in-between frames (e.g. `bob` nested in `bob`). Fix: AnimatedCode sets `data-busy` while animating and shoot.cjs waits for no busy pane plus the scene tween. Lesson: tests of an animated page must wait on the page's own state, never on a guessed delay.
- **A caption stated a wrong rule**: "Careful with parents" said x and y join "the last line above that is still on" (that is `color red`, a string). 4 of 6 caught it. Correct: with `position` gone, its lines land in its parent `cube`.
- **"The rest of the line is the value"** contradicted end-of-line comments after a tab. Now: the value runs to the end of the line, or to the next tab.
- **Tab after a key vs after a value** was never stated; now on the horizontal slide's note.
- **Code-in-strings before any cube** made `click` meaningless (5 of 6). The user's original spec put multiline after the first cube; moved there.
- **Growing text overflowed** while the zoom waited until after the edit. Now zoom out happens before the edit, zoom in after.
- Quiz: Q8 (turn off a line) 6/6, Q10 (`x  1` is `" 1"`) 6/6, Q9 (parent case) 6/6 by the example, with the caption flagged as contradicting it.
- Still open after round 2 (not addressed): a one-page grammar/rule table (asked by 4), the security model for `click` (now one sentence), TOML/S-expression comparison (PL professor), padding spaces in "Line it up" being data (3 flagged; the user chose that style; the note says it).
- `deltatab` on npm rejects `?` in keys although the dtab README allows it: the package lags the repo. Slides follow the installed parser.
- Using one `scratchpad.py` for several jobs nearly re-ran a deck edit; the stacker now lives in `stack.py`.

## 2026-12-03, user study round 3 (~night EST)
- Screenshots now wait for settled panes: no participant reported mismatched JSON or half-animated slides (round 2 had 6 of 6 on slide 9).
- Remaining flags and fixes:
  - Tab after a value = next sibling arrived without setup (5 of 6). The repeated "Vertical" position slide was the most-skipped slide (4 of 6). Replaced both with "After a value, a tab moves on" (`cube→color red→size 2`) and "Both rules on one line". This drops the vertical position step of the user's spec #4; the study backed it strongly.
  - "Extra spaces are data" taught on the layout slide (4 of 6 wanted it early): now on "What can go where" with `x  1`, and "Line it up" points back to it.
  - "Careful with parents" read as an unannounced trap: retitled "Careful: lines under it stay on".
  - A comma in a key looked like a contradiction of the key rule: the key note now says a comma means something else, coming up. The multiline note now says `js` is a tag before the tag slide.
- Not addressed: silent comments vs "errors are loud" (two participants), the app's number coercion rule, TOML comparison.

## 2026-12-03, user study round 4 (string rules, ~late night EST)
- Q11 empty value, Q12 leading spaces, Q13 literal quotes and backslash, Q15 "no escapes": 6 of 6 correct each.
- Q14 tab in a value: all 6 found a working form, but 3 said the deck never shows one. Added "A tab in a value" (multiline txt with a tab between columns).
- Still raised: tab meaning flips mid-line (15, 16), the comment-under-parent trap (23), multiline/tag slides crowded (33-35), list merge behavior unstated, parse stops at first error or not, editors turning tabs into spaces.
## 2026-12-03, typing animation
- typingFrames used a character diff: person -> people interleaved tiny deletions and insertions. Now it keeps the common start and end, backspaces the middle, types the new middle. Edit-mode steps that rewrite one line in place are typed instead of morphed (user #26).

## 2026-12-04, after midnight EST: motion and appendix
- Cursor (user #27, #29): big deletions (a newline, or more than 12 characters) and block comments are drag-selected, then applied at once. Setting `cursor on|off`, on by default. The JSON pane has no cursor: the user liked watching it erase.
- First line-deletion selection started mid-line (editHunk slid the span to after a tab). alignToLines slides a pure line deletion back to the line start.
- "Later lines win" (11 -> 12) looked chaotic: scattered single-line deletions between edits, each selected, and the JSON morphing through odd shapes until tokens overlapped. editSteps now deletes first (runs merge into one selection), then edits and inserts top to bottom.
- Edit mode now types inserted lines (user #34); a deleted line still glides away after its selection.
- `move` between texts with no shared word was a plain crossfade (13 -> 14, user #35); it now becomes retype.
- Code panes had no wheel scrolling (user #32): text is moved by a transform, so the pane never overflowed. Wheel now sets the same scroll offset, clamped. Added a JSON TOO TALL check; the four-cube slides needed compact JSON at 48 columns instead of 44.
- Appendix (user #31): `appendix` list in deck.dtab, its own settings from the defaults, hash #/aN, arrows stay in the part, overview tabs. Facts checked against the parser: cat merges dictionaries and appends lists; a file missing its final newline joins lines and can error. Language comparison facts are from the specs as I know them (TOML forbids redefining keys; YAML 1.1 reads NO as false; Python configparser strict mode rejects repeated sections); not checked against live docs.
- test_pure import edits by string replace twice duplicated an import name; check the import line after such edits.

## 2026-12-04, early morning EST: preview languages, appendix study, motion rules
- Preview: `preview json|yaml|toml`. YAML from deltatab's own toYAML (tools.js, unpublished: installed from GitHub as deltatab-tools; CI fetches it). TOML via smol-toml with toYAML's scalar rule.
- Appendix study round 1 (6 personas): 6/6 called the JSON pane rigged (dtab strings vs typed YAML/TOML); 6/6 found "where dtab is better" the least convincing (bare claims, two contradicted on screen); 4/6 asked for the YAML version; order used lists before list internals; the newline slide did not show a boundary; the parser slide was wordy and not "whole". Fixed: `scalars strings|native` (comparison opens on dtab's strings, then the JSON a person writes); one "The trade" slide with only backed claims; YAML 1.1 named; TOML cat claim limited to shared keys; comparison first; the newline catch keeps the file comment visible and backspaces one newline (eggs swallows " user.dtab", no error); parser loop complete, JSON pane hidden.
- Lazy fold animation (user #38): the slide only moved tokens but animated as line edits. Rule: edit/type become move when both texts hold the same words (commented words count as different). Covers the fold, Line it up, two tabs. Removed a now-useless explicit `anim move` (Vertical) and a redundant `anim type`.
- The newline catch first animated as delete-a-line + retype: the line planner cannot express "backspace one newline". Rule: type the one differing span directly when it takes fewer keystrokes than line by line, unless it types a newline in front of text on the same line (that text would ride along, the push-sideways motion the user rejected in #23). Ties stay line by line.
- Appendix study round 2: comparison judged mostly fair; "cat is a merge" and the newline trap most convincing. Remaining: "The trade" came before its evidence and its note overclaimed (5/6); the parser loop dense and incomplete (5/6); cat used list appending before the list slides; the all-strings JSON read as a strawman; TOML dropped the comment. Fixed: The trade moved to the end with an honest note; parser loop cut; Inside the parser now precedes Combining files; first slide titled "What dtab gives your program"; TOML keeps the top comment; shorter YAML/TOML notes. Still open from the study: no slide demonstrates TOML's duplicate-key error or YAML 1.1 reading NO (both captioned, not shown).
- Unindent typed tab by tab (user #46, slide 11 -> 12): editSteps treated a reindent as a changed line, one typed step each. Rule: a run of lines that only change leading tabs (nothing typed between them) is one step, and a step that only moves code glides over a full transition in edit and type modes. Reindents keep their place in the top-to-bottom order, so 9 -> 10 still types bob before age indents under it.
- Cross-links (user #40, #44): GitHub mark (simple-icons) in the slide and playground headers; dtab README has "View the Tutorial" under the logo caption, its Pages header a Tutorial link; the README's YAML tools section is a collapsed details block (#43). dtab pushed (34cf2e8).
- Vertical to horizontal (user #47) first animated as nonsense: deletions-first removed the header lines, so every in-between text meant something else (JSON full of multiline junk). Then the line aligner paired leaves with nothing: a new pair score (0.9) for "same text with keys typed in front". Then top-down typing still broke meaning: a horizontal line followed by a still-indented line turns it into multiline text. Lesson: the order that keeps meaning is direction-dependent (horizontal to vertical: top-down; vertical to horizontal: the mirror, bottom-up). `anim restructure` scores three plans (deletions first, deletions last, mirror) with the real parser and keeps the one with the fewest broken in-between texts; broken ones never reach the JSON.
- Same mechanism gives the lists intro (user #50): item1/item2/item3 to commas passes through "cannot mix" errors; restructure keeps them out of the JSON.
- `source self` (user #49): a slide's dtab is its own raw entry from deck.dtab (selfSources cuts it out by line), so the recursion needs no hand-copied text.
- Header colors (user #51): the yellow key / orange tag never showed anywhere in the deck. The grammar cannot see deeper lines, so VS Code colors headers with semantic tokens from deltatab's headers.js; this project only ran the grammar. Now every dtab pane runs headers.lookaheadTokens and paints those spans (paintSpans).
- One-character changes (user #52): first_name -> first name typed as erase/redraw jitter; a flick is clearer. `anim snap` is now a deck choice (slide 7), the JSON flicks with it.
- Cube labels (user #55): `label` floats above its cube via CSS2DRenderer (upright, multiline, tabs aligned), above the bounding sphere so a turned cube never covers it. Adding scene/state.js to test_pure exposed a wrong, never-run example: lerpColor mixes in linear light (three.js), black/white midpoint is #bcbcbc, not #808080. Docstring corrected to the actual behavior.
