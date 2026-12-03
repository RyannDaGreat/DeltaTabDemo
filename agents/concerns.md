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
