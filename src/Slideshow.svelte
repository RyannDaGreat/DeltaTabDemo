<!--
  Slideshow: dtab on the left, JSON on the right, optional 3D scene under the JSON.
  Keys: → / Space / PageDown next, ← / PageUp back, Home / End, n notes, e open in playground, f fullscreen.
  The slide number lives in the URL hash (#/3), so a reload (or a deck hot-reload) stays on the slide.
-->
<script>
  import { fade } from "svelte/transition";
  import deckText from "./deck.dtab?raw";
  import { parseDeck } from "./deck.js";
  import { parseResult } from "./parse.js";
  import { prettyJson } from "./prettyjson.js";
  import { easeInOut } from "./scene/state.js";
  import AnimatedCode from "./textanim/AnimatedCode.svelte";
  import Scene from "./scene/Scene.svelte";
  import SplitPane from "./lib/SplitPane.svelte";

  let { onplay } = $props();

  const TRANSITION_MS = 500; // every animated change, for now
  const SCENE_HIDDEN = 0.999; // rsplit at or above this means no scene
  const JSON_MORPH_MS = 300; // short, so the JSON keeps up with dtab edit steps
  const COMPACT_JSON_WIDTH = 44; // columns a one-line container may use in compact JSON

  const slides = parseDeck(deckText);
  const indexFromHash = () => Math.min(slides.length - 1, Math.max(0, (parseInt(location.hash.replace("#/", ""), 10) || 1) - 1));

  let index = $state(indexFromHash());
  let slide = $derived(slides[index]);
  let settled = $state(slides[indexFromHash()].dtab);
  let result = $derived(parseResult(settled));
  let lastGood = $state(parseResult(""));
  let showNotes = $state(true);
  let mode = $state("edit"); // how the dtab pane animates the current step
  let jsonFinal = $derived.by(() => {
    const r = parseResult(slide.dtab);
    return r.error ? null : prettyJson(r.data, slide.settings.json === "compact" ? COMPACT_JSON_WIDTH : 0);
  });
  let jsonText = $derived(prettyJson(lastGood.data, slide.settings.json === "compact" ? COMPACT_JSON_WIDTH : 0));
  let splitL = $state([slides[indexFromHash()].settings.split]);
  let splitR = $state([slides[indexFromHash()].settings.rsplit]);

  $effect(() => {
    if (!result.error) lastGood = result;
  });

  $effect(() => {
    history.replaceState(null, "", `#/${index + 1}`);
  });

  /** Command (animates the split state). Tweens both boundaries to the slide's settings. */
  function tweenSplits(toL, toR) {
    const fromL = splitL[0], fromR = splitR[0];
    const start = performance.now();
    const step = (now) => {
      const t = easeInOut((now - start) / TRANSITION_MS);
      splitL = [fromL + (toL - fromL) * t];
      splitR = [fromR + (toR - fromR) * t];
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
    index = next;
    tweenSplits(slides[next].settings.split, slides[next].settings.rsplit);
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
          <span class="label">dtab</span>
          <AnimatedCode
            code={slide.dtab}
            {mode}
            showTabs={slide.settings.tabs === "show"}
            showSpaces={slide.settings.spaces === "show"}
            durationMs={TRANSITION_MS}
            onsettle={(text) => (settled = text)}
          />
        {:else}
          <SplitPane orientation="vertical" bind:splits={splitR}>
            {#snippet children(j)}
              {#if j === 0}
                <span class="label">JSON</span>
                <AnimatedCode code={jsonText} layoutCode={jsonFinal} lang="json" durationMs={JSON_MORPH_MS} dim={!!result.error} />
                {#if result.error}
                  <div class="error" transition:fade={{ duration: TRANSITION_MS / 2 }}>{result.error}</div>
                {/if}
              {:else}
                <div class="scene-pane" class:hidden={splitR[0] >= SCENE_HIDDEN}>
                  <Scene data={lastGood.data} durationMs={TRANSITION_MS} active={splitR[0] < SCENE_HIDDEN} />
                </div>
              {/if}
            {/snippet}
          </SplitPane>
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
