<!--
  Overview: every slide as a card, grouped under its section, scrollable. Opened with Escape from the slides.
  Click a card (or arrows + Enter) to open that slide; Escape goes back to the current one.
  It zooms in from slightly larger while the deck behind it recedes and blurs (see Slideshow.svelte);
  closing reverses it, centered on the chosen card.
-->
<script>
  import { onMount, tick } from "svelte";
  import { getHighlighter, dtabHtml } from "./textanim/highlighter.js";
  import { groupSections } from "./deck.js";

  let { slides, current, onpick, onclose, origin = $bindable("50% 50%") } = $props();

  const TAB_SIZE = 4;
  const ZOOM_FROM = 1.06; // the overview starts this much larger and settles to 1
  const DURATION_MS = 480; // same as --overview-ms
  const EASE = (t) => 1 - Math.pow(1 - t, 3);

  const groups = groupSections(slides);
  let selected = $state(current);
  let highlighter = $state(null);
  let cards = [];

  onMount(async () => {
    highlighter = await getHighlighter();
    await tick();
    cards[current]?.scrollIntoView({ block: "center" });
  });

  /**
   * Pure function (Svelte transition). Fades in while zooming from ZOOM_FROM to 1; the outro runs it backwards.
   */
  function zoom() {
    return { duration: DURATION_MS, easing: EASE, css: (t) => `opacity: ${t}; transform: scale(${ZOOM_FROM - (ZOOM_FROM - 1) * t})` };
  }

  /** Command (sets origin, calls onpick). Opens slide `index`, zooming toward its card. */
  function pick(index) {
    const rect = cards[index].getBoundingClientRect();
    origin = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;
    onpick(index);
  }

  function onkeydown(event) {
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key === "Escape") onclose();
    else if (event.key === "Enter") pick(selected);
    else if (event.key in moves) {
      selected = Math.min(slides.length - 1, Math.max(0, selected + moves[event.key]));
      cards[selected].scrollIntoView({ block: "nearest", behavior: "smooth" });
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }
</script>

<svelte:window {onkeydown} />

<div class="overview" style:transform-origin={origin} transition:zoom>
  <div class="inner">
    {#each groups as group, g}
      <section>
        <h2><span class="num">{String(g + 1).padStart(2, "0")}</span>{group.name}</h2>
        <div class="grid">
          {#each group.slides as { index, slide }}
            <button
              class="card"
              class:current={index === current}
              class:selected={index === selected}
              bind:this={cards[index]}
              onclick={() => pick(index)}
              onmouseenter={() => (selected = index)}
            >
              <span class="title">{slide.title}</span>
              <pre class="code">{@html dtabHtml(highlighter, slide.dtab, TAB_SIZE)}</pre>
              <span class="index">{index + 1}</span>
            </button>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</div>

<style>
  .overview {
    position: fixed;
    inset: 0;
    z-index: 10;
    overflow-y: auto;
    background: color-mix(in srgb, var(--bg) 70%, transparent);
  }
  .inner {
    max-width: var(--overview-max-width);
    margin: 0 auto;
    padding: var(--overview-pad);
  }
  section + section {
    margin-top: var(--section-gap);
  }
  h2 {
    display: flex;
    justify-content: center;
    align-items: baseline;
    gap: var(--space-m);
    margin: 0 0 var(--space-l);
    font-size: var(--title-font-size);
    font-weight: 400;
    color: var(--fg);
  }
  .num {
    color: var(--faint);
    font-size: var(--label-font-size);
    letter-spacing: var(--label-tracking);
    font-variant-numeric: tabular-nums;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--card-min-width), 1fr));
    gap: var(--card-gap);
  }
  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-s);
    aspect-ratio: 16 / 9;
    padding: var(--space-m);
    overflow: hidden;
    text-align: left;
    font: inherit;
    color: var(--fg);
    background: var(--bg-raised);
    border: 1px solid var(--hairline);
    border-radius: var(--card-radius);
    cursor: pointer;
    transition:
      transform var(--overview-ms) var(--overview-ease),
      border-color var(--overview-ms) var(--overview-ease);
  }
  .card.selected {
    transform: translateY(var(--card-lift));
    border-color: var(--muted);
  }
  .card.current {
    border-color: var(--accent);
  }
  .title {
    font-size: var(--small-font-size);
  }
  .code {
    flex: 1;
    margin: 0;
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: var(--card-code-size);
    line-height: var(--code-line-height);
    tab-size: 4;
    color: var(--fg);
    mask-image: linear-gradient(to bottom, black 70%, transparent);
  }
  .code :global(.ws-tab),
  .code :global(.ws-space) {
    color: transparent !important;
  }
  .index {
    position: absolute;
    right: var(--space-m);
    bottom: var(--space-s);
    color: var(--faint);
    font-size: var(--label-font-size);
    font-variant-numeric: tabular-nums;
  }
</style>
