<!--
  App: slideshow by default; playground at #play. Pressing e on a slide opens its dtab in the playground.
-->
<script>
  import Slideshow from "./Slideshow.svelte";
  import Playground from "./Playground.svelte";

  let route = $state(location.hash.startsWith("#play") ? "play" : "slides");
  let playText = $state("");
  let playLsplit = $state(undefined); // the slide's scene boundary; undefined (opened from #play) shows the scene
  let returnHash = "#/1";

  function openPlayground(text, lsplit) {
    returnHash = location.hash;
    playText = text;
    playLsplit = lsplit;
    location.hash = "#play";
    route = "play";
  }
  function backToSlides() {
    location.hash = returnHash;
    route = "slides";
  }
</script>

{#if route === "play"}
  <Playground initial={playText} initialLsplit={playLsplit} onback={backToSlides} />
{:else}
  <Slideshow onplay={openPlayground} />
{/if}
