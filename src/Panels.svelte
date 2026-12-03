<!--
  Panels: the one layout shared by the slides and the playground.
  dtab top left, 3D scene bottom left, JSON on the right at full height (it is the tallest).
  split = left/right boundary, lsplit = left column top/bottom boundary (at or above SCENE_HIDDEN the scene is off).
  The dtab and json snippets fill their panes; the error, if any, shows over the JSON.
-->
<script>
  import { fade } from "svelte/transition";
  import Scene from "./scene/Scene.svelte";
  import SplitPane from "./lib/SplitPane.svelte";

  let { split = $bindable([0.5]), lsplit = $bindable([0.5]), data, error = null, durationMs = 500, previewLabel = "JSON", dtab, json } = $props();

  const SCENE_HIDDEN = 0.999;
</script>

<SplitPane orientation="horizontal" bind:splits={split}>
  {#snippet children(i)}
    {#if i === 0}
      <SplitPane orientation="vertical" bind:splits={lsplit}>
        {#snippet children(j)}
          {#if j === 0}
            <span class="label">dtab</span>
            {@render dtab()}
          {:else}
            <div class="scene-pane" class:hidden={lsplit[0] >= SCENE_HIDDEN}>
              <Scene {data} {durationMs} active={lsplit[0] < SCENE_HIDDEN} />
            </div>
          {/if}
        {/snippet}
      </SplitPane>
    {:else}
      <span class="label">{previewLabel}</span>
      {@render json()}
      {#if error}
        <div class="error" transition:fade={{ duration: durationMs / 2 }}>
          {error}
          <span class="error-hint">The {previewLabel} shows the last version without an error.</span>
        </div>
      {/if}
    {/if}
  {/snippet}
</SplitPane>

<style>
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
  .error-hint {
    display: block;
    margin-top: var(--space-s);
    color: var(--muted);
    font-family: var(--font-ui);
    font-size: var(--small-font-size);
  }
  .scene-pane {
    position: absolute;
    inset: 0;
    border-top: 1px solid var(--hairline);
  }
  .scene-pane.hidden {
    visibility: hidden;
  }
</style>
