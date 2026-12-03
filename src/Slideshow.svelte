<!--
  Slideshow: dtab top left, optional 3D scene bottom left, JSON on the right at full height (it is the tallest).
  Keys: → / Space / PageDown next, ← / PageUp back, Home / End, n notes, e open in playground, f fullscreen.
  The slide number lives in the URL hash (#/3), so a reload (or a deck hot-reload) stays on the slide.
-->
<script>
  import { fade } from "svelte/transition";
  import deckText from "./deck.dtab?raw";
  import { parseDeck, crossesSetting } from "./deck.js";
  import { parseResult } from "./parse.js";
  import { prettyJson } from "./prettyjson.js";
  import { effectiveMode } from "./textanim/steps.js";
  import { easeInOut } from "./scene/state.js";
  import AnimatedCode from "./textanim/AnimatedCode.svelte";
  import Scene from "./scene/Scene.svelte";
  import SplitPane from "./lib/SplitPane.svelte";

  let { onplay } = $props();

  const TRANSITION_MS = 500; // every animated change, for now
  const SCENE_HIDDEN = 0.999; // lsplit at or above this means no scene
  const JSON_MORPH_MS = 300; // short, so the JSON keeps up with dtab edit steps
  const COMPACT_JSON_WIDTH = 44; // columns a one-line container may use in compact JSON

  const slides = parseDeck(deckText);
  const indexFromHash = () => Math.min(slides.length - 1, Math.max(0, (parseInt(location.hash.replace("#/", ""), 10) || 1) - 1));

  let index = $state(indexFromHash());
  let slide = $derived(slides[index]);
  let settled = $state(slides[indexFromHash()].dtab);
  let result = $derived(parseResult(settled));
  let lastGood = $state(parseResult(slides[indexFromHash()].dtab)); // last error-free parse; error slides keep it
  let showNotes = $state(true);
  let mode = $state("edit"); // how the dtab pane animates the current step
  let jsonMode = $state("move"); // the JSON follows dtab's steps with short morphs, or erases and retypes with it
  // The JSON layout (compact/expanded) switches only when the dtab text has reached the slide, like zoom.
  let jsonCompact = $state(slides[indexFromHash()].settings.json === "compact");
  let jsonZoom = $state(slides[indexFromHash()].settings.jsonzoom);
  let jsonText = $derived(prettyJson(lastGood.data, jsonCompact ? COMPACT_JSON_WIDTH : 0));

  /** Command (sets settled and lastGood; at the slide's final text also the JSON layout and zoom). Called by the dtab pane each time a step of text is in place. */
  function onDtabSettle(text) {
    // Synchronous on purpose: data, layout and zoom must change together, or the JSON pane animates a mix.
    const parsed = parseResult(text);
    if (!parsed.error) lastGood = parsed;
    settled = text;
    if (text !== slide.dtab) return;
    jsonCompact = slide.settings.json === "compact";
    jsonZoom = slide.settings.jsonzoom;
  }
  let splitL = $state([slides[indexFromHash()].settings.split]);
  let splitS = $state([slides[indexFromHash()].settings.lsplit]);


  $effect(() => {
    history.replaceState(null, "", `#/${index + 1}`);
  });

  /** Command (animates the split state). Tweens both boundaries to the slide's settings. */
  function tweenSplits(toL, toR) {
    const fromL = splitL[0], fromR = splitS[0];
    const start = performance.now();
    const step = (now) => {
      const t = easeInOut((now - start) / TRANSITION_MS);
      splitL = [fromL + (toL - fromL) * t];
      splitS = [fromR + (toR - fromR) * t];
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function go(to) {
    const next = Math.min(slides.length - 1, Math.max(0, to));
    if (next === index) return;
    // Going back replays the transition of the slide we leave, in reverse; typing backwards would be slow, so it becomes edit.
    const anim = next > index ? slides[next].settings.anim : slides[index].settings.anim;
    mode = next > index ? anim : anim === "type" ? "edit" : anim;
    jsonMode = effectiveMode(mode, slides[index].dtab, slides[next].dtab) === "retype" ? "retype" : "move";
    // Panels are deltas: they move only when a slide on the way sets them, so a dragged split stays put.
    const toL = crossesSetting(slides, index, next, "split") ? slides[next].settings.split : splitL[0];
    const toS = crossesSetting(slides, index, next, "lsplit") ? slides[next].settings.lsplit : splitS[0];
    index = next;
    tweenSplits(toL, toS);
  }

  function onkeydown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const actions = {
      ArrowRight: () => go(index + 1),
      PageDown: () => go(index + 1),
      " ": () => go(index + 1),
      ArrowLeft: () => go(index - 1),
      PageUp: () => go(index - 1),
      Home: () => go(0),
      End: () => go(slides.length - 1),
      n: () => (showNotes = !showNotes),
      e: () => onplay(slide.dtab),
      f: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()),
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
  }
</script>

<svelte:window {onkeydown} />

<div class="deck">
  <header>
    {#key slide.title}
      <h1 in:fade={{ duration: TRANSITION_MS, delay: TRANSITION_MS / 2 }} out:fade={{ duration: TRANSITION_MS / 2 }}>{slide.title}</h1>
    {/key}
  </header>

  <main>
    <SplitPane orientation="horizontal" bind:splits={splitL}>
      {#snippet children(i)}
        {#if i === 0}
          <SplitPane orientation="vertical" bind:splits={splitS}>
            {#snippet children(j)}
              {#if j === 0}
                <span class="label">dtab</span>
                <AnimatedCode
                  code={slide.dtab}
                  {mode}
                  zoom={slide.settings.zoom}
                  showTabs={slide.settings.tabs === "show"}
                  showSpaces={slide.settings.spaces === "show"}
                  durationMs={TRANSITION_MS}
                  onsettle={onDtabSettle}
                />
              {:else}
                <div class="scene-pane" class:hidden={splitS[0] >= SCENE_HIDDEN}>
                  <Scene data={lastGood.data} durationMs={TRANSITION_MS} active={splitS[0] < SCENE_HIDDEN} />
                </div>
              {/if}
            {/snippet}
          </SplitPane>
        {:else}
          <span class="label">JSON</span>
          <AnimatedCode code={jsonText} lang="json" mode={jsonMode} zoom={jsonZoom} durationMs={JSON_MORPH_MS} dim={!!result.error} />
          {#if result.error}
            <div class="error" transition:fade={{ duration: TRANSITION_MS / 2 }}>{result.error}</div>
          {/if}
        {/if}
      {/snippet}
    </SplitPane>
  </main>

  <footer>
    <span class="note" class:off={!showNotes}>
      {#key slide.note}<span in:fade={{ duration: TRANSITION_MS }}>{slide.note}</span>{/key}
    </span>
    <span class="count">{index + 1} / {slides.length}</span>
  </footer>
</div>

<style>
  .deck {
    display: grid;
    grid-template-rows: var(--title-height) 1fr var(--note-height);
    height: 100%;
  }
  header {
    display: grid;
    place-items: center;
    border-bottom: 1px solid var(--hairline);
  }
  header h1 {
    grid-area: 1 / 1;
    margin: 0;
    font-size: var(--title-font-size);
    font-weight: 400;
    letter-spacing: 0.01em;
  }
  main {
    position: relative;
    min-height: 0;
  }
  .label {
    position: absolute;
    top: var(--space-m);
    left: var(--space-m);
    z-index: 2;
    color: var(--faint);
    font-size: var(--label-font-size);
    letter-spacing: var(--label-tracking);
    text-transform: uppercase;
  }
  .error {
    position: absolute;
    left: 50%;
    bottom: var(--space-l);
    transform: translateX(-50%);
    z-index: 3;
    max-width: 90%;
    padding: var(--space-s) var(--space-m);
    color: var(--error);
    border-left: 2px solid var(--error);
    background: var(--bg-raised);
    font-family: var(--font-mono);
    font-size: var(--error-font-size);
  }
  .scene-pane {
    position: absolute;
    inset: 0;
    border-top: 1px solid var(--hairline);
  }
  .scene-pane.hidden {
    visibility: hidden;
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-m);
    padding: 0 var(--space-m);
    border-top: 1px solid var(--hairline);
    color: var(--muted);
    font-size: var(--note-font-size);
  }
  .note.off {
    visibility: hidden;
  }
  .count {
    color: var(--faint);
    font-variant-numeric: tabular-nums;
  }
</style>
