<!--
  HoverBar: a row of top bar controls, hidden until the mouse is over the top bar (the <header> it sits in).
  Mousedown is cancelled so the controls never take focus: Space and the arrows keep driving the slides, and the
  playground editor keeps its caret. A <select> is the exception: cancelling its mousedown keeps it from opening
  (it gives focus back itself once a choice is made). Styles its icon buttons and checkbox labels alike everywhere.
-->
<script>
  let { children } = $props();
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="bar" onmousedown={(event) => event.target.closest("select") || event.preventDefault()}>
  {@render children()}
</div>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-m);
    opacity: 0;
    transition: opacity var(--overview-ms) var(--overview-ease);
  }
  :global(header:hover) .bar {
    opacity: 1;
  }
  .bar :global(button) {
    display: grid;
    padding: 0;
    color: var(--faint);
    background: none;
    border: 0;
    font-size: var(--icon-size);
    cursor: pointer;
  }
  .bar :global(label) {
    color: var(--muted);
    font-size: var(--small-font-size);
    cursor: pointer;
  }
  .bar :global(button:hover),
  .bar :global(label:hover) {
    color: var(--fg);
  }
</style>
