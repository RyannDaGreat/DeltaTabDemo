<!--
  Slideshow: dtab top left, optional 3D scene bottom left, JSON on the right at full height (it is the tallest).
  Keys: → / Space / PageDown next, ← / PageUp back, Home / End, n notes, e open in playground, f fullscreen,
  Escape: overview of all slides by section. Shift+Left/Right: previous/next slide with no animation at all.
  Hovering the top bar shows controls. Left: view all slides (as Escape), enter playground (as e). Right
  (ViewControls, shared with the playground): previous / next slide, show cube,
  show spaces, show tabs, GitHub. A ticked box overrides the deck from then on; show cube acts like dragging the split.
  The slide number lives in the URL hash (#/3, or #/a2 for the appendix), so a reload (or a deck hot-reload) stays on the slide.
  Arrows stay within the current part (main talk or appendix); the overview (Escape) switches between them.
-->
<script>
  import { fade } from "svelte/transition";
  import { untrack } from "svelte";
  import { crossesSetting, partRange } from "./deck.js";
  import { parseResult } from "./parse.js";
  import { previewText } from "./preview.js";
  import { effectiveMode } from "./textanim/steps.js";
  import { tween } from "./tween.js";
  import AnimatedCode from "./textanim/AnimatedCode.svelte";
  import Panels from "./Panels.svelte";
  import Overview from "./Overview.svelte";
  import ViewControls from "./ViewControls.svelte";
  import HoverBar from "./HoverBar.svelte";
  import overviewIcon from "@iconify-icons/mdi/view-grid-outline";
  import playgroundIcon from "@iconify-icons/mdi/pencil-box-outline";
  import Icon from "@iconify/svelte";
  import previousIcon from "@iconify-icons/mdi/arrow-left-circle-outline";
  import nextIcon from "@iconify-icons/mdi/arrow-right-circle-outline";

  let { slides, onplay, fileControls } = $props(); // slides: the parsed deck (App owns its text)

  const TRANSITION_MS = 500; // every animated change, for now
  const JSON_MORPH_MS = 300; // short, so the JSON keeps up with dtab edit steps
  const COMPACT_JSON_WIDTH = 48; // columns a one-line container may use in compact JSON
  const SCENE_SPLIT = 0.5; // scene boundary for show cube when the slide hides the scene
  const SCENE_HIDDEN = 1; // lsplit that hides the scene
  const SCENE_SHOWN_BELOW = 0.999; // as Panels decides it

  /** Query (reads location.hash). Deck index named by the hash: #/3 is main slide 3, #/a2 appendix slide 2. */
  const indexFromHash = () => {
    const [, appendix, number] = location.hash.match(/^#\/(a?)(\d+)/) || [, "", "1"];
    const [first, last] = partRange(slides, appendix ? "appendix" : "main");
    if (first < 0) return 0;
    return Math.min(last, first + Math.max(0, parseInt(number, 10) - 1));
  };

  let index = $state(indexFromHash());
  const start = untrack(() => slides[index]); // the slide we open on: these states start from it, then follow the slides
  let slide = $derived(slides[Math.min(index, slides.length - 1)]); // an edited deck may have fewer slides
  let partSize = $derived(slides.filter((s) => s.part === slide.part).length);
  let settled = $state(start.dtab);
  let result = $derived(parseResult(settled));
  /** Query (parses slides). The last error-free parse at or before slide `i`, so an error slide opened directly still shows JSON. */
  function lastGoodAt(i) {
    for (let j = i; j >= 0; j--) {
      const parsed = parseResult(slides[j].dtab);
      if (!parsed.error) return parsed;
    }
    return parseResult("");
  }
  let lastGood = $state(lastGoodAt(indexFromHash())); // last error-free parse; error slides keep it
  let showNotes = $state(true);
  let tabsOverride = $state(null); // the top bar's show tabs checkbox; null = follow each slide's tabs setting
  let spacesOverride = $state(null); // same for show spaces
  let highlightOverride = $state(null); // same for highlighting
  let langOverride = $state(null); // the top bar's language menu; null = each slide's preview setting
  let showHighlight = $derived(highlightOverride ?? slide.settings.highlight === "on");
  let showTabs = $derived(tabsOverride ?? slide.settings.tabs === "show");
  let showSpaces = $derived(spacesOverride ?? slide.settings.spaces === "show");
  let mode = $state("edit"); // how the dtab pane animates the current step
  let overviewOpen = $state(false);
  let origin = $state("50% 50%"); // the deck recedes toward / returns from this point (the picked card)
  let flicking = $state(false); // the last move was a Shift+arrow flick: panes, zoom and scene change at once
  let jsonMode = $state("move"); // the JSON follows dtab's steps with short morphs, or erases and retypes with it
  // The JSON layout (compact/expanded) switches only when the dtab text has reached the slide, like zoom.
  let jsonCompact = $state(start.settings.json === "compact");
  let jsonZoom = $state(start.settings.jsonzoom);
  let previewLang = $state(start.settings.preview); // switches with layout and zoom
  let nativeScalars = $state(start.settings.scalars === "native");
  let jsonText = $derived(previewText(previewLang, lastGood.text, lastGood.data, jsonCompact ? COMPACT_JSON_WIDTH : 0, nativeScalars));

  /** Pure function. What a dtab text means, as canonical JSON (null when it does not parse). */
  const meaning = (text) => parseResult(text).json;

  /** Command (sets settled and lastGood; at the slide's final text also the JSON layout and zoom). Called by the dtab pane each time a step of text is in place. */
  function onDtabSettle(text) {
    // Synchronous on purpose: data, layout and zoom must change together, or the JSON pane animates a mix.
    const parsed = parseResult(text);
    if (!parsed.error) lastGood = parsed;
    settled = text;
    if (text !== slide.dtab) return;
    setPreviewLang(langOverride ?? slide.settings.preview);
    nativeScalars = slide.settings.scalars === "native";
    jsonCompact = slide.settings.json === "compact";
    jsonZoom = slide.settings.jsonzoom;
  }
  /** Command (sets previewLang, jsonMode). The right pane switches language, erasing and retyping (the texts share nothing). */
  function setPreviewLang(next) {
    if (next !== previewLang) jsonMode = "retype";
    previewLang = next;
  }

  let splitL = $state([start.settings.split]);
  let splitS = $state([start.settings.lsplit]);
  let sceneShown = $derived(splitS[0] < SCENE_SHOWN_BELOW);

  /** Command (tweens splitS). Shows the scene pane (at the slide's boundary if it has one) or hides it. */
  function toggleScene(show) {
    const shown = slide.settings.lsplit < SCENE_HIDDEN ? slide.settings.lsplit : SCENE_SPLIT;
    tween(splitS[0], show ? shown : SCENE_HIDDEN, TRANSITION_MS, (v) => (splitS = [v]));
  }


  $effect(() => {
    history.replaceState(null, "", `#/${slide.part === "appendix" ? "a" : ""}${slide.number}`);
  });

  /** Command (animates the split state). Tweens both boundaries to the slide's settings. */
  function tweenSplits(toL, toS) {
    tween(splitL[0], toL, TRANSITION_MS, (v) => (splitL = [v]));
    tween(splitS[0], toS, TRANSITION_MS, (v) => (splitS = [v]));
  }

  function go(to) {
    const [first, last] = partRange(slides, slide.part);
    const next = Math.min(last, Math.max(first, to));
    if (next === index) return;
    flicking = false;
    // Going back replays the transition of the slide we leave, in reverse; typing backwards would be slow, so it becomes edit.
    const anim = next > index ? slides[next].settings.anim : slides[index].settings.anim;
    mode = next > index ? anim : anim === "type" ? "edit" : anim;
    const how = effectiveMode(mode, slides[index].dtab, slides[next].dtab);
    jsonMode = how === "retype" || how === "snap" ? how : "move"; // a flick flicks the JSON too
    // Panels are deltas: they move only when a slide on the way sets them, so a dragged split stays put.
    const toL = crossesSetting(slides, index, next, "split") ? slides[next].settings.split : splitL[0];
    const toS = crossesSetting(slides, index, next, "lsplit") ? slides[next].settings.lsplit : splitS[0];
    index = next;
    tweenSplits(toL, toS);
  }

  /**
   * Command (sets index, mode, flicking, splits). Jumps straight to slide `to`, no text animation (used by the
   * overview). `instant` also skips every other animation: panes, zoom, scroll and the 3D scene (Shift+arrows).
   */
  function jump(to, instant = false) {
    if (to === index) return;
    flicking = instant;
    mode = "snap";
    jsonMode = "snap";
    const otherPart = slides[to].part !== slide.part; // a new part starts from its own settings
    const toL = otherPart || crossesSetting(slides, index, to, "split") ? slides[to].settings.split : splitL[0];
    const toS = otherPart || crossesSetting(slides, index, to, "lsplit") ? slides[to].settings.lsplit : splitS[0];
    index = to;
    if (instant) (splitL = [toL]), (splitS = [toS]);
    else tweenSplits(toL, toS);
  }

  /** Command (calls jump). Flicks `step` slides along this part, with no animation at all. */
  function flick(step) {
    const [first, last] = partRange(slides, slide.part);
    jump(Math.min(last, Math.max(first, index + step)), true);
  }

  /** Command (sets origin, overviewOpen). Opens the overview of all slides, zooming out from the middle. */
  function openOverview() {
    origin = "50% 50%";
    overviewOpen = true;
  }

  /** Command (calls onplay). Opens this slide in the playground, keeping its scene pane shown or hidden. */
  function openPlayground() {
    onplay(slide.dtab, splitS[0], { part: slide.part, number: slide.number });
  }

  function onkeydown(event) {
    if (overviewOpen || event.metaKey || event.ctrlKey || event.altKey) return;
    const flicks = { ArrowRight: 1, ArrowLeft: -1 }; // Shift+arrow: straight to the next or previous slide, no animation
    if (event.shiftKey && flicks[event.key]) {
      event.preventDefault();
      return flick(flicks[event.key]);
    }
    const actions = {
      ArrowRight: () => go(index + 1),
      PageDown: () => go(index + 1),
      " ": () => go(index + 1),
      ArrowLeft: () => go(index - 1),
      PageUp: () => go(index - 1),
      Home: () => go(partRange(slides, slide.part)[0]),
      End: () => go(partRange(slides, slide.part)[1]),
      n: () => (showNotes = !showNotes),
      e: openPlayground,
      f: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()),
      Escape: openOverview,
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
  }
</script>

<svelte:window {onkeydown} />

<div class="deck" class:receded={overviewOpen} style:transform-origin={origin}>
  <header>
    {#key slide.title}
      <h1 in:fade={{ duration: TRANSITION_MS, delay: TRANSITION_MS / 2 }} out:fade={{ duration: TRANSITION_MS / 2 }}>{slide.title}</h1>
    {/key}
    <span class="corner left">
      <HoverBar>
        <button title="View all slides (Esc)" aria-label="View all slides" onclick={openOverview}><Icon icon={overviewIcon} /></button>
        <button title="Edit this slide in the playground (e)" aria-label="Enter playground" onclick={openPlayground}><Icon icon={playgroundIcon} /></button>
        {@render fileControls?.()}
      </HoverBar>
    </span>
    <span class="corner">
      <ViewControls cube={sceneShown} spaces={showSpaces} tabs={showTabs} oncube={toggleScene} onspaces={(v) => (spacesOverride = v)} ontabs={(v) => (tabsOverride = v)}
        highlight={showHighlight}
        onhighlight={(v) => (highlightOverride = v)}
        lang={langOverride ?? ""}
        follow={slide.settings.preview}
        onlang={(v) => {
          langOverride = v || null;
          setPreviewLang(langOverride ?? slide.settings.preview);
        }}
      >
        {#snippet before()}
          <button title="Previous slide (←)" aria-label="Previous slide" onclick={() => go(index - 1)}><Icon icon={previousIcon} /></button>
          <button title="Next slide (→)" aria-label="Next slide" onclick={() => go(index + 1)}><Icon icon={nextIcon} /></button>
        {/snippet}
      </ViewControls>
    </span>
  </header>

  <main>
    <Panels bind:split={splitL} bind:lsplit={splitS} data={lastGood.data} error={result.error} durationMs={flicking ? 0 : TRANSITION_MS} previewLabel={previewLang.toUpperCase()}>
      {#snippet dtab()}
        <AnimatedCode
          code={slide.dtab}
          {mode}
          cursor={slide.settings.cursor === "on"}
          zoom={slide.settings.zoom}
          {showTabs}
          {showSpaces}
          plain={!showHighlight}
          durationMs={flicking ? 0 : TRANSITION_MS}
          onsettle={onDtabSettle}
          {meaning}
          scrollTo={slide.scrollLine}
        />
      {/snippet}
      {#snippet json()}
        <AnimatedCode code={jsonText} lang={previewLang} mode={jsonMode} zoom={jsonZoom} durationMs={flicking ? 0 : JSON_MORPH_MS} dim={!!result.error} plain={!showHighlight} />
      {/snippet}
    </Panels>
  </main>

  <footer>
    <span class="note" class:off={!showNotes}>
      {#key slide.note}<span in:fade={{ duration: TRANSITION_MS }}>{slide.note}</span>{/key}
    </span>
    <span class="count">{slide.part === "appendix" ? "Appendix " : ""}{slide.number} / {partSize}</span>
  </footer>
</div>

{#if overviewOpen}
  <Overview
    {slides}
    current={index}
    bind:origin
    onpick={(i) => {
      jump(i);
      overviewOpen = false;
    }}
    onclose={() => (overviewOpen = false)}
  />
{/if}

<style>
  .deck {
    transition:
      transform var(--overview-ms) var(--overview-ease),
      filter var(--overview-ms) var(--overview-ease),
      opacity var(--overview-ms) var(--overview-ease);
    display: grid;
    grid-template-rows: var(--title-height) 1fr var(--note-height);
    height: 100%;
  }
  .deck.receded {
    transform: scale(var(--overview-recede-scale));
    filter: blur(var(--overview-blur));
    opacity: var(--overview-recede-opacity);
    pointer-events: none;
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
  .corner {
    grid-area: 1 / 1;
    justify-self: end;
    padding: 0 var(--space-m);
  }
  .corner.left {
    justify-self: start;
  }
  main {
    position: relative;
    min-height: 0;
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
