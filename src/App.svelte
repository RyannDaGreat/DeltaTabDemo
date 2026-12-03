<!--
  App: slideshow by default; playground at #play. Pressing e on a slide opens its dtab in the playground.
  The app owns the deck text: editing a slide in the playground writes it back into that slide's entry.
  Save links a file on this computer and every change autosaves to it; Open loads a deck file and links it.
  While the dev server runs, an edit of src/deck.dtab on disk updates the open deck in place.
-->
<script>
  import Slideshow from "./Slideshow.svelte";
  import Playground from "./Playground.svelte";
  import DeckFile from "./DeckFile.svelte";
  import { BUILT_IN_DECK, onDeckFileChange } from "./deckSource.js";
  import { parseDeck, replaceSlideDtab } from "./deck.js";
  import { pickSaveFile, pickOpenFile, readText, canWrite, askWrite, writeText } from "./deckFile.js";

  const AUTOSAVE_MS = 300; // write this long after the last change
  const ECHOES_KEPT = 5; // our own recent writes, so the dev server sending them back changes nothing

  let route = $state(location.hash.startsWith("#play") ? "play" : "slides");
  let playText = $state("");
  let playLsplit = $state(undefined); // the slide's scene boundary; undefined (opened from #play) shows the scene
  let editTarget = $state(null); // {part, number} of the slide the playground edits; null = scratch
  let returnHash = "#/1";

  let deckText = $state(BUILT_IN_DECK);
  let slides = $state(parseDeck(BUILT_IN_DECK));
  let deckError = $state(""); // a deck that does not parse keeps the last good slides and shows why
  let fileHandle = $state.raw(null);
  let fileStatus = $state("");
  let written = []; // texts this app wrote to the file, newest last

  $effect(() => {
    try {
      slides = parseDeck(deckText);
      deckError = "";
    } catch (e) {
      deckError = e.message; // shown on screen; the slides stay at the last deck that parsed
    }
  });

  $effect(() =>
    onDeckFileChange((text) => {
      if (text !== deckText && !written.includes(text)) deckText = text;
    }),
  );

  $effect(() => {
    const text = deckText, handle = fileHandle;
    if (!handle) return;
    fileStatus = "unsaved";
    const timer = setTimeout(() => save(handle, text), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  });

  /** Command (writes the linked file, sets fileStatus). Autosave: writes only if already allowed. */
  async function save(handle, text) {
    if (!(await canWrite(handle))) return void (fileStatus = "click save to allow writing");
    written = [...written, text].slice(-ECHOES_KEPT);
    try {
      await writeText(handle, text);
      fileStatus = "saved";
    } catch (e) {
      fileStatus = "not saved: " + e.message;
      console.error(e);
    }
  }

  /** Command (may open a dialog or prompt). Links a file if none, asks to write it if needed, then saves now. */
  async function saveClicked() {
    try {
      const handle = fileHandle ?? (await pickSaveFile());
      if (!(await canWrite(handle)) && !(await askWrite(handle))) return void (fileStatus = "writing not allowed");
      fileHandle = handle;
      await save(handle, deckText);
    } catch (e) {
      if (e.name === "AbortError") return; // the dialog was cancelled
      fileStatus = "not saved: " + e.message;
      console.error(e);
    }
  }

  /** Command (opens a dialog). Loads a deck file (if it parses) and links it, so later edits save to it. */
  async function openClicked() {
    try {
      const handle = await pickOpenFile();
      const text = await readText(handle);
      parseDeck(text); // a file that is not a deck is reported and not loaded
      deckText = text;
      fileHandle = handle;
    } catch (e) {
      if (e.name === "AbortError") return; // the dialog was cancelled
      fileStatus = "not opened: " + e.message;
      console.error(e);
    }
  }

  /** Command (sets deckText). The playground's text goes into the slide it edits, if any; a `source deck` slide is the whole deck. */
  function onPlayChange(text) {
    if (!editTarget) return;
    const slide = slides.find((s) => s.part === editTarget.part && s.number === editTarget.number);
    if (!slide || slide.dtab === text) return;
    deckText = slide.source === "deck" ? text : replaceSlideDtab(deckText, editTarget.part, editTarget.number, text);
  }

  function openPlayground(text, lsplit, target) {
    returnHash = location.hash;
    playText = text;
    playLsplit = lsplit;
    editTarget = target;
    location.hash = "#play";
    route = "play";
  }
  function backToSlides() {
    location.hash = returnHash;
    route = "slides";
  }
</script>

{#snippet fileControls()}
  <DeckFile name={fileHandle?.name} status={fileStatus} onopen={openClicked} onsave={saveClicked} />
{/snippet}

{#if route === "play"}
  <Playground
    initial={playText}
    initialLsplit={playLsplit}
    title={editTarget ? `Editing ${editTarget.part === "appendix" ? "appendix " : ""}slide ${editTarget.number}` : "Playground"}
    onchange={onPlayChange}
    onback={backToSlides}
    {fileControls}
  />
{:else}
  <Slideshow {slides} onplay={openPlayground} {fileControls} />
{/if}
{#if deckError}<div class="deck-error glass">deck not loaded: {deckError}</div>{/if}

<style>
  .deck-error {
    position: fixed;
    top: var(--title-height);
    left: 50%;
    transform: translateX(-50%);
    z-index: 20;
    padding: var(--space-s) var(--space-m);
    color: var(--error);
    font-family: var(--font-mono);
    font-size: var(--small-font-size);
  }
</style>
