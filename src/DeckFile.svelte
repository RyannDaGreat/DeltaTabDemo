<!--
  DeckFile: open and save buttons for the deck file, and which file is linked. Sits in a top bar's HoverBar.
  Save links a file (and asks to write it, if needed); after that every edit is saved to it by itself.
-->
<script>
  import Icon from "@iconify/svelte";
  import openIcon from "@iconify-icons/mdi/folder-open-outline";
  import saveIcon from "@iconify-icons/mdi/content-save-outline";
  import { FILE_ACCESS } from "./deckFile.js";

  let { name = "", status = "", onopen, onsave } = $props();
  const UNSUPPORTED = "Saving to a file needs Chrome or Edge";
</script>

<button title={FILE_ACCESS ? "Open a deck file (edits save to it)" : UNSUPPORTED} aria-label="Open deck file" disabled={!FILE_ACCESS} onclick={onopen}><Icon icon={openIcon} /></button>
<button title={FILE_ACCESS ? (name ? `Save to ${name}` : "Save the deck to a file (edits then save by themselves)") : UNSUPPORTED} aria-label="Save deck file" disabled={!FILE_ACCESS} onclick={onsave}><Icon icon={saveIcon} /></button>
{#if name}<span class="file">{name} · {status}</span>{/if}

<style>
  .file {
    color: var(--muted);
    font-size: var(--small-font-size);
    white-space: nowrap;
  }
  button:disabled {
    opacity: var(--dim-opacity);
    cursor: not-allowed;
  }
</style>
