# DeltaTabDemo — Manifest

## Goal
A Svelte web project, hosted on GitHub Pages as `RyannDaGreat/DeltaTabDemo`, that will demo DeltaTab (dtab).
Three reference repos sit in `repos/`: DeltaTab, Lab-In-A-Cube (an old React 3D lab-environment engine), and SvelteLib. Over time we pull pieces out of them into this project, cherry-picking what we want.
What the demo does is not yet decided. For now the site is a simple hello world page.

## Glossary
- **dump**: a self-contained, portable project folder that is its own git repo. No absolute paths in or out.
- **DeltaTab / dtab**: the user's config format: tab-separated paths, later lines are deltas on earlier ones. Repo `RyannDaGreat/dtab`; npm package `deltatab`.
- **Lab-In-A-Cube (LIAC)**: the user's 2019 web 3D game engine for teachers to build virtual labs (React 16, create-react-app). The user said "Lab&Cube" (voice-to-text).
- **SvelteLib**: the user's Svelte 5 component library (`RyannDaGreat/SvelteLib`), used as the reference for setup and Pages deploy.
- **scratchpad**: `agents/.scratchpad/`, the AI's throwaway workspace.

## Layout
```
AGENTS.md                  agent instructions, points to agents/
index.html                 Vite entry
src/main.js                mounts App.svelte
src/App.svelte             the page
vite.config.js             base = $PAGES_BASE or "/"
svelte.config.js
package.json
.github/workflows/pages.yml  build with Vite, deploy dist/ to Pages on push to main
repos/dtab                 submodule: RyannDaGreat/dtab
repos/Lab-In-A-Cube        submodule: RyannDaGreat/Lab-In-A-Cube
repos/SvelteLib            submodule: RyannDaGreat/SvelteLib
agents/                    todo, manifest, concerns, .scratchpad/
```

## Decisions (with why)
- **Svelte for the entire project** — user requirement.
- **Top-level `src/` + Vite, build to `dist/`, deployed by GitHub Actions** — user proposed top-level src and build; this is how SvelteLib deploys, and the Actions flow means the build output is never committed (`dist/` is gitignored). The committed-`docs/` alternative was not used.
- **Vite `base` from `PAGES_BASE`** — a project site lives at `/DeltaTabDemo/`, and Vite bakes asset URLs at build time. The workflow sets `PAGES_BASE=/<repo>/` (both slashes).
- **Repos as submodules** — they are source material to cherry-pick from, not dependencies. Submodules keep the dump one git repo while recording exact upstream commits, with relative paths only.
- **Lab-In-A-Cube choice** — `Lab-In-A-Cube` is the public repo with the project description. Pending user confirmation.

## User requirements (transcript)
1. "Hello, so I have a repository somewhere on my GitHub called Lab&Cube. I also have a repository called DeltaTab. Please create in a dump a top level whose folders will include one called repos. In there you'll clone both of those. Start, create an agents folder from which you will create the correct manifest files and whatnot, and then talk to me once out loud with the say command."
2. "When you're ready, you can push this as DeltaTabDemo with a simple index.html. We're going to use Svelte for this entire project. Please also look up SvelteLib, which is one of my other projects. You're going to have top-level SRC and build, I assume, unless that's not how to do things for GitHub pages."

3. "I suppose you could also clone SvelteLib into the repos. We're gonna need to push this with a simple hello world index html on the top when we're ready. We're gonna be pulling things out of the repos, cherry picking what we want and don't want over time."

## Verification
- `npx vite build` passes locally; with `PAGES_BASE=/DeltaTabDemo/` the built `dist/index.html` references `/DeltaTabDemo/assets/...`.
- After push: the Pages workflow succeeds and https://ryanndagreat.github.io/DeltaTabDemo/ shows the page.
