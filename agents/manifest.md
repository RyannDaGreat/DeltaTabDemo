# DeltaTabDemo — Manifest

## Goal
An animated slideshow plus interactive playground that **teaches DeltaTab (dtab)** to people, and
**explains the language to people who are interested in languages**. It's for a talk at a language seminar
(professors and students), to be given 2026-12-04. Hosted on GitHub Pages as `RyannDaGreat/DeltaTabDemo`.

The screen is split. The **left pane is dtab** and the **right pane is the JSON** it parses to. Later
the right pane splits top/bottom and the bottom becomes a **three.js scene** driven by the same dtab
(cubes that move and recolor when the text changes). Moving between slides (arrow keys, back and
forth) **animates** the text: tokens slide from old places to new places (3Blue1Brown / Keynote
Magic Move style), or text gets typed. The JSON animates as well. The scene tweens at the same time.

**Problem being solved:** a talk about a syntax needs the audience to see *how text maps to data*, and how
text edits map to data edits. Static slides can't show that. Hand-animating every slide doesn't scale,
and the deck must stay **malleable**: the user iterates on it over time.

**Core idea of the engine:** the author writes **only the dtab text of each slide** (plus a short title
and narration note). Everything else is derived. The JSON comes from `dtab.parse`, the scene from the
parsed JSON, and each animation from the diff between consecutive slides. Adding or changing a slide is
editing one file: `src/deck.dtab`.

Three reference repos sit in `repos/` (submodules): DeltaTab, Lab-In-A-Cube, SvelteLib. We cherry-pick
from them into this project over time.

## Glossary
- **dtab / DeltaTab**: the user's config language. Tab-separated paths, later lines are deltas on earlier ones. Repo `RyannDaGreat/dtab`; npm `deltatab`.
- **dump**: a self-contained, portable project folder that is its own git repo. No absolute paths in or out.
- **Lab-In-A-Cube (LIAC)**: the user's 2019 web 3D lab engine. Its `.djson` configs were dtab's ancestor. Origin of the delta/scene idea.
- **SvelteLib**: the user's Svelte 5 component library. Its `PowerRP` app (branch `powerrp`) is a slideshow where slides are deltas and frames are `pure(document, slide, alpha)`. We borrow `SplitPane`/`SplitView` from it.
- **deck**: `src/deck.dtab`, the whole slideshow as one dtab file.
- **slide**: one entry of the deck's `slides` list. It holds the dtab text shown on the left, plus a title, a note and layout settings.
- **settings fold**: slide layout settings (split ratios, layout, animation mode) carry over from the previous slide unless the slide sets them (the PowerRP delta idea, applied to settings).
- **magic move**: token-level animated transition between two code texts (library `shiki-magic-move`).
- **typing transition**: the text changes by visibly deleting and then typing characters, instead of moving tokens.
- **horizontal / vertical style**: the user's names for dtab layouts. Vertical = one entry per line, every level indented (the tallest form, like normally formatted JSON). Horizontal = one long line, where the tabs step deeper along a path. dtab's own README calls a line "a path into a tree".
- **burrowing**: the user's placeholder word for "each tab on a line steps one level deeper". The options list is in `agents/naming.md`. The slides currently use the README's word, **path**.
- **narration notes**: tiny speaker text at the bottom of the screen, toggled with `n`.
- **playground**: the interactive page where anyone types dtab and sees JSON and the scene live.
- **agentic user study**: fresh weak-model agents act as test audience members (impatient students, skeptical professors) and are quizzed on what they learned from screenshots of the deck.
- **VLM check**: looking at rendered screenshots with a vision model to verify that things look right.

## Layout
```
AGENTS.md                    agent instructions, points to agents/
index.html                   Vite entry
src/main.js                  mounts App.svelte
src/App.svelte               router: slideshow (default) or playground (#play)
src/deck.dtab                THE DECK. Edit this to change slides.
src/deck.js                  parses deck.dtab into slides; settings fold (pure)
src/textanim/                animation engine: steps.js (edit steps, mode choice), typing.js, fit.js (scroll), tokens.js, AnimatedCode.svelte
src/scene/                   three.js scene from parsed dtab (pure state + tween + renderer)
src/lib/                     components copied from SvelteLib (SplitPane, SplitView)
vite.config.js               base = $PAGES_BASE or "/"
.github/workflows/pages.yml  build + deploy to Pages on push to main
repos/                       submodules: dtab, Lab-In-A-Cube, SvelteLib
agents/                      todo, manifest, concerns, naming, .scratchpad/
```

## Decisions (with why)
- **Svelte for the entire project**: user requirement.
- **Top-level `src/` + Vite, `dist/` deployed by GitHub Actions**: matches SvelteLib. No build output is committed.
- **Vite `base` from `PAGES_BASE`**: a project site lives at `/DeltaTabDemo/`, and Vite bakes asset URLs at build time.
- **Repos as submodules**: they are source material to cherry-pick from, not dependencies.
- **Deck written in dtab**: it shows off the language, it's one file to edit, and Vite hot-reloads it. The JSON is never hand-written; it's always `JSON.stringify(dtab.parse(slide.dtab), null, 2)`, so it can't drift from the parser.
- **shiki-magic-move + Shiki with dtab's own TextMate grammar**: the user rejected CodeMirror ("crusty") and wants text that moves between slides. Shiki highlights with the real grammar (`deltatab/vscode/syntaxes/dtab.tmLanguage.json`), including the languages embedded in multiline strings. The colors come from dtab's VS Code theme, so the slides match the editor.
- **Font sizing by CSS transform scale, authored per slide**: magic move measures tokens in layout pixels, so the container is scaled instead of changing the font size. The scale is the `zoom` / `jsonzoom` setting, not auto-fit. The text is anchored top left like an editor. User (#12): text that zooms and recenters during every edit "is horrible to look at". So zoom changes only where the text changes entirely, and it applies **after** the edit has finished. When text is taller than its pane, it scrolls to keep the changed line visible (`followScroll`).
- **Layout: dtab top left, 3D scene bottom left, JSON right at full height** (user #12: the JSON is the tallest thing). `split` is the left/right boundary and `lsplit` the left column's top/bottom boundary.
- **Settings are deltas** (user #17): a slide sets only what it changes, and `check_deck.mjs` flags a setting equal to the value already in effect. The panels move only when a slide on the way sets `split`/`lsplit` (`crossesSetting`), so a split the presenter dragged stays put.
- **Edit animation = a person editing** (user #10, #11): `editSteps` (src/textanim/steps.js) aligns lines (weighted LCS) and makes one step per changed line, top to bottom. Each step is a short magic-move morph with `enhanceMatching` off, because that option pairs equal tokens anywhere and sends `age 24` flying. Leaving tokens fade before moving tokens move, and new ones fade in last, so nothing overlaps. Modes: `edit` (default), `type` (the same steps, typed), `retype` (erase all, type from scratch), `move` (one global morph, used only where the point is that the same tokens rearrange: vertical/horizontal).
- **Unrelated texts retype by themselves** (user #13, #15, #16): `edit`/`type` become `retype` when the old and new text share no line (`effectiveMode`). The JSON pane then erases and retypes too, while the dtab types.
- **The JSON follows the dtab step by step**: the dtab pane calls `onsettle(text)` for each intermediate text. The Slideshow parses it synchronously and sets the data, the JSON layout and the JSON zoom together. The layout and zoom switch only when the text has reached the slide's final text.
- **Scene = tween toward `parse(current text)`**: the same rule serves slides and playground, and it makes the cube move *while* text is typed or moved. Tween time is 0.5 s for everything (user: "point five seconds, you might change that later"), constant `TRANSITION_SECONDS`.
- **Playground editor = Monaco**: "VS Code-like". dtab ships `monaco.mjs` to color it the VS Code way.
- **Lab-In-A-Cube 3D code not reused directly**: it targets three.js r~100 through proxy objects. The new scene is small, modern three.js with an HDR environment. The LIAC idea of objects as keys, with transform/color as nested keys, is kept.

## Deck format (`src/deck.dtab`)
Documented in the comment header of `src/deck.dtab` itself (single source; see the semantic binding `deck-format`).

## Scene schema (what the 3D pane understands)
Every top-level key whose value is a dictionary is a cube. Keys inside it:
`position x y z`, `rotation x y z` (degrees), `size x y z`, `color <css color>`, `wireframe true|false`,
`click <tag>` + multiline body (JavaScript bodies run on click, with `cube` bound to a small API).
A top-level `background <name>` picks the environment. Unknown keys are ignored. Non-numeric numbers show an
error in the scene pane instead of being silently dropped.

## Semantic Bindings
- `deck-format`: the deck format. Members: the comment header of `src/deck.dtab`, `parseDeck` in `src/deck.js`.
- `scene-schema`: the keys the scene understands. Members: the "Scene schema" section above, `sceneFromData` in `src/scene/state.js`.

## User requirements (transcript, near-verbatim; voice-to-text artifacts fixed)
1. "Hello, so I have a repository somewhere on my GitHub called Lab-In-A-Cube. I also have a repository called DeltaTab. Please create in a dump a top level whose folders will include one called repos. In there you'll clone both of those. Start, create an agents folder from which you will create the correct manifest files and whatnot, and then talk to me once out loud with the say command."
2. "When you're ready, you can push this as DeltaTabDemo with a simple index.html. We're going to use Svelte for this entire project. Please also look up SvelteLib, which is one of my other projects. You're going to have top-level SRC and build, I assume, unless that's not how to do things for GitHub pages."
3. "I suppose you could also clone SvelteLib into the repos. We're gonna need to push this with a simple hello world index html on the top when we're ready. We're gonna be pulling things out of the repos, cherry picking what we want and don't want over time."
4. The slideshow specification:

   > Alright, so basically what I was thinking of this, I'm going to be giving a talk tomorrow. I need to give a demonstration of DeltaTab, and I was thinking that we could give a half presentation, half interactive demo, where the left side could be DeltaTab, and look at my... actually no, well you can look at my SvelteLib slideshow thing, and you'll see that I have a whole delta system in there and in Lab-In-A-Cube. It's the same idea, but instead of being so strict about WebGL, like we are in the SvelteLib one, what I want is a text box that moves and changes font size and uses not the crusty one that we have now, CodeMirror, but uses a VS Code-like thing on the left that animates from slide to slide, that manages to actually animate differences in text, so that it can actually animate clicking and dragging a piece of text from one place to another, like 3Blue1Brown does, so maybe it's not actually going to be VS Code-like. But the idea, so maybe there's two parts, there's the interactive demo part, and then there's that part, which is the actual slideshow part, and you can come up with a framework to do this.
   >
   > The tutorial will be something like this. First, we introduce the very basics of DeltaTab, and on the left side is DeltaTab, and on the right side is JSON. It will just introduce really basic things, like very simple JSON, nested dicts with strings in it, nothing special yet, uses regular formatting. Then it will show why it's called DeltaTab. It will then show another paragraph typed on the bottom of that one, like that, then adds some things into the other JSON, and all this will be animated, and I should be able to go back and forth with arrow keys and navigate between the slides with animations in each one, just like inside my SvelteLib demo. And the JSON should be animated just as much, like the JSON should also look really good. Sometimes it will be typing, sometimes you'll see like text moving around. If you can come up with like an engine to actually do this, so that you don't have to program it by hand each time, that would be awesome. But it has to look fantastic. You can launch a miniature Sonnet research frenzy to find frameworks that do this, but also if you think it's easier to do it yourself, just do it yourself. It probably is easier to do it yourself, but you can get inspiration for the web if you need to.
   >
   > Anyway, the whole point is that, yeah, we would have one on the left, one on the right, and then once we introduce the concept of deltas, right? Well, the first thing we actually have to do before any of that, I forgot, is we have to introduce the difference between a dictionary and a string, and say strings are the only data type. You can have like narration notes on the bottom of here, something that I can read like tiny. Don't use too much text. Right. Number one rule of presentations is don't clutter everything, like focus on literally only what you need and nothing else. Browser should be split 50/50 for now, but it should be a movable tab because SvelteLib provides like splittable movable tabs, and of course you can animate that boundary at the time if you need to. And the code can always be centered and maximally sized for a big screen. We add more code, sometimes it might be dynamically sized, smaller, sometimes larger, but generally be nicer if you have that settled out.
   >
   > I'm going to say, yeah, so first thing we need to introduce is like different dictionaries, and then show just a dictionary by itself, nothing. And then, yeah, then we show the deltas. Deltas are the next thing, right? And then the next thing after that would be showing how you can do one-liner things. And looking at all the examples for my Lab-In-A-Cube, and you'll see that sometimes, and I actually want to start showing these examples, in still creating JSON at this point, and JSON should be syntax highlighted. So this is the dtab, everything is syntax highlighted actually. So I can do something like, "cube1 position x 3 y 2 z 4," and actually type that out chunk by chunk by chunk to show. Well, first of all, do it regularly. First do it in the nested regular way, which is like, like newline indent, indent, newline indent, indent, indent, newline indent, indent, indent, and then show, well, just do like cube color red first, actually, because then it's just one entry. And we'll animate that into like one line to show that when you just use multiple tabs in a row, it burrows deeper. You can call this burrowing or whatever, nested burrowing. I don't know what we would call this. You can look up a research term for it and see if there's a good term for it, unless dtab already has a term. Come up with a smorgasbord of options for me. Choose the best one for now, but make it a placeholder, and then animate that into one line and say these are the same thing. And then if I'm doing the presentation before, because the way it is, I use my arrow keys to go backwards and forwards to animate it to and from, to and from, to and from.
   >
   > And then we'll do another one, another like non-burrowed one, like fully expanded, we'll call it like indent style, or no, normal style. Normal, yeah, normal style is just like, you know, regular indents that looks like JSON is normally formatted. Every single thing is on a new line. Nothing is on the same line. That's normal style. Actually, we could even call that vertical style, because it's always going to be the tallest way to do anything. Actually, yeah, vertical style versus horizontal style, which is when we do one long line. So yeah, we're going to go from horizontal formatting to vertical formatting to horizontal formatting, right? But then we're going to show like cube in vertical format, it would say like cube, like position x and then new line position y, like, and then like new line z 3, something like that. And then show that multiple strings can also be horizontal and then do that entire position thing on it and show that, you know, cube1 position this and next line is cube1 position this and say this is how you can trade off horizontal or vertical space. And then next slide, it's like you animate both of them to vertical then horizontal.
   >
   > And then say, let's like turn this into something physical. And then the next slide, instead of showing just JSON, we'll actually split the right tab top and bottom. And I think that if you look at Lab-In-A-Cube, it might even do this already, but the bottom part will then be a three.js environment, but we can make it prettier because this is a very limited demo, but you could actually reuse a lot of code from Lab-In-A-Cube to do this if you want. It actually might be wise to do that to get a head start on things. But this can be prettier, I can have more graphics can be like an HDR environment because like WebGL, I made that project so long ago, I'm sure we can have prettier graphics. And the other thing is that we don't want to have to do all that boilerplate that Lab-In-A-Cube does for this, we just want to control the basics of the basic scene. So we'll have just like HDR background is like maybe built in for now until we override it in a later slide. And we'll have like cube and it will be like texture dice. And then like we'll have then rotations x, y, z or something. And then when the dtab changes here, right during that animation period, the cube, like just like in Lab-In-A-Cube, it will animate so that when the text is animating, so is the cube, and each of these animations will have a variable time, will be the same time for all differences in all slides for now, which will just be, we'll say point five seconds, you might change that later. But for now it will be point five seconds and we'll show one cube and then we'll show us changing the color of the cube and changing the position and x, y and z and rotating the dice. Got to make sure with your VLM that you can actually see multiple sides of the cube where it's really boring. We could even say wireframe true, wireframe false. But like some perspective thing from which the camera is put in a way that you can actually see the cube. Maybe the cube is in the dice is even on the floor or something. I don't know. Actually, we'll keep it simple for now. It floats in space. But like still we want to be able to see it. So maybe we move the camera then to the right, but we should be able to see multiple sides. Otherwise, the cube will just like a square and that's boring. Perspective is nice. And yeah, we'll animate different things about that. And then we'll introduce another cube. We'll say like, hey, let's introduce another cube.
   >
   > So then we're going to... oh, somewhere earlier, by the way, before we introduce the other cube, I need to talk about comments. I forgot about comments. We need to introduce how comments work and also say that all keys... we should show actually a little bit of rules versus like a few slides about the rules. We can put this like right after we show the cube, just a little bit more rules about comments and stuff where this is between adding the first cube and adding the second one. No, I take that back, before we add the cubes when we're still in JSON space. We need to add yeah, a little bit more because we also need, yeah, before we actually show the cubes, we need to show what the JSON looks like and focus on that. We need to focus on comments and show that when you have a key that's a string, it's not a comment. I like delete characters. It becomes a comment when it's just a space as an empty string. And that's the reason why. And then show that you can put a comment in between, like in the middle of a line, you can put a comment at the end, and this gives you total freeform to write it however you want.
   >
   > And then another thing we would need to demo somehow is multiline, somehow got to fit that in there. We'll just say that we can, if I want to, like let's say there's an action that the cube does when you click it, we'll say like cube and then a click action and then insert JavaScript and then show it's a single line, insert some basic thing as a single line, but then say but we can actually make this into a multiline because as you know, if you have a string and we then add a sub thing in vertical mode, it makes no sense because the string has been created and the string is not a key, it's a value. So what this does is it turns it into a value and then show that the JSON does not change when I change that from Python to JavaScript to bash, but that the syntax highlighting does change for that. And let's say when clicking the cube, it just means the cube, like cube.emitParticles, cube.sleep, cube.makeNoise or something, like three lines of JavaScript. And then show that, yeah, that this is syntax highlighted and then show like a few other lines like cube python something and show some Python code, cube SQL something, SQL code. And then we're going to delete all that and then move on to adding the second cube as I was talking about.
   >
   > And the reason why is because we want to then show that second cube and well, we're going to introduce the second cube, put it to the right of the first, move the first one a little bit to the left so that now they're both in the center and say like cube2 is green, then add another one that says like a little bit down, like cube3 is like purple or something. But then and then like cube4 there, right. And we're going to do this like in a compact way so that they can see all of it. But what we're then going to do is show comma notation, how you can condense things on comma. We're going to say like cube1, cube2, comma, cube3, comma, cube4, size x comma y comma z point five. We may actually want to introduce this earlier when we're just introducing things before the cube. We'll say like the very first slides to introduce commas. So like Bob comma Billy age 24 or something like that.
   >
   > And of course, then like we would also want to be able to have people just like a fine interactive demo thing, which would be a page that looks just like this. But then you can like play with this yourself and type things in yourself. All right. That's my specification. See if you can turn my idea into something more coherent. This should be probably done with the user study to make sure that everything actually looks good. And then yeah.
   >
   > We need a way to keep this slideshow malleable, because we're going to have to iterate on it and work on it over time. So, yeah. Alright, get working.
5. "When you're done, please open it in my browser and notify me. Make sure to run some like agentic user studies on it to make sure they can understand it, if they can't understand the presentation. Like create some tests for them. If from this presentation alone, they're not able to like write dtab or like understand why certain errors happen or like manipulate it themselves or have tons of basic questions that we failed to answer, or if they get confused halfway or they get bored, like simulate impatient children or like an advisor actually, because we're really talking to like professors and students. This is going to be for a language seminar. So make sure to transcribe everything I say by the way. And like add that to the manifest. You can go into fork mode if you need to."
6. "Basically, this is a tutorial page to teach people how to use DeltaTab. That's the purpose of this."
7. "But it's also to explain the language to people who are interested in languages."

8. "Of course, we want to be able to visualize the tabs sometimes and the white space sometimes, and also not other times when you think it's appropriate and when you think it's not. This should be one of the things we can vary from slide to slide, animated just like everything else."
9. "I also have some GitHub repository that has a bunch of Futura fonts, but you can also use Jost if you want. Don't use any default fonts, please. Have taste. We should be able to use a few fonts that are good, not just the default bullshit. And also don't try to use that sickly blue theme that so many AIs use. Let's try to keep it clean."
   "I'm not a bubblemeister, I'm not looking for bubbly bubbles everywhere. Sometimes glass can look nice, though. I don't know if we need it, but I do know it would look nice, in general, sort of, kind of. Still vague on if we need it or not."
   "Can I preview this somehow without bothering you? Can you like open it so I can take a look?"
10. "Why did age 24 not animate properly? Take a look at how that actually worked. Look at the in-betweens. It doesn't really make sense for that age to go all the way over there. It makes more sense if the age were to go to the right and then the other stuff would be animated below it in a sequence or something to show intuitively what a person would actually do when they're typing."
11. "Paying attention to the in-betweens and how it starts and ends is very important. Irrational movement is going to be confusing for people. Movement for the sake of movement doesn't help anybody. It has to be deliberate and intentional, and if that means you have to add more control into your cues, so be it."
12. "Like, ask yourself, does it make sense that, like, the text should be entirely moving and zooming all over the place? That's so confusing. It would be better if the text is written and then is zoomed. Or maybe it's better if we just decide one zoom level overall and only change the zoom level between places that have, like, entirely different text. Probably that would be better, right? In the case of the JSON, maybe it's when it gets too tall. Maybe it even makes sense to have it, like, scroll through or something. Or maybe the JSON should go on the left and the dtab should go on the top. Gotta play with some different arrangements. Maybe the dtab should be on the top left, the cube should be on the bottom left, and the JSON is on the right because it's the tallest thing. I mean, sometimes it's okay for it to change size when you write, but generally, like, the size is, like, animated in a different way from the text and then, like, the text just zooms in multiple directions in each animation. It's horrible to look at. It also doesn't really feel like we're telling much of a story right now, but that's a higher level issue."
13. "Like when it says name hello world then name Bob Smith and these are like totally different, maybe it's better to like typewriter erase all of it first and then go to the next one writing it all again from scratch rather than just fading the two texts."
14. "See, that's an artistic decision that you should be capable of making, or at least your framework should let you do between slides."
15. "In fact, the animation of the erasing text could actually be really fun to watch on the JSON on the right."
16. "When two texts have basically nothing in common, that should probably be the type of transition we choose."
17. (While I was filming, about the panels.) "Oops, didn't mean to interrupt, just meant to say: unless a slide desires a certain panel arrangement it shouldn't set it (i.e. deltas)."
18. "It's also noting: dtab has but one type: string. 555 goes to "555", 5.5 goes to "5.5". This is for simplicity. Few rules."

## Story (response to #12 "not telling much of a story", plus the user study)
Open on the finished four-dice scene and its dtab ("This scene is a text file"), then promise that by the end every character will be readable. Then: why another config language (JSON noise, YAML type guessing), the rules one at a time, deltas (why the name), errors, vertical/horizontal, commas, lists, comments, multiline code, then rebuild the opening scene step by step and return to it ("Now you can read it"). It closes with the whole language on one slide, how to load it (pip/npm), and the playground. Repeated slides that every study participant flagged were cut (36 slides instead of 41).

## Slide outline (interpretation of #4, in order)
1. Title. 2. `key value`: strings are the only data type. 3. A key alone is an empty dictionary. 4. Children by indenting. Nested dicts.
5. Commas: `bob,billy	age 24`. 6. Deltas: a second paragraph typed below merges into the same JSON (why "Delta"). 7. Lists (brief, since a language audience will ask).
8. Vertical vs horizontal: `cube	color red`, then the `position x y z` versions, then mixed. Animated both ways.
9. Comments: delete a key's characters until the entry starts with a space and it becomes a comment. Comments mid-line and at line end.
10. Multiline strings: `click` as one line, then as a body. Change the tag js → python → bash: JSON identical, highlighting changes. Python and SQL examples.
11. Errors (for the language audience: mixed named and comma keys, type change). 12. Scene: one cube, color, position, rotation, wireframe.
13. More cubes, then comma fan-out `cube1,cube2,cube3,cube4	size	x,y,z .5`. 14. Background override. 15. Playground.

## Verification
- `npx vite build` passes. With `PAGES_BASE=/DeltaTabDemo/`, the built HTML references `/DeltaTabDemo/assets/...`.
- Puppeteer script in `agents/.scratchpad/` screenshots every slide, before and after each transition, and fails on console errors.
- VLM check: the cube shows at least 2 faces (perspective), text fits the pane, nothing is cluttered.
- Agentic user study: Haiku participants as fresh `claude -p` subprocesses (personas: impatient student, skeptical PL professor, advisor, careful grad student) see only the slide screenshots + notes. Then they take a quiz: write dtab for given JSON, predict JSON from dtab, explain given errors, list unanswered questions, say where they got bored or confused. Results go in `agents/concerns.md`; fixes go back into the deck.
- After deploy: the Pages workflow succeeds and https://ryanndagreat.github.io/DeltaTabDemo/ shows the deck.
