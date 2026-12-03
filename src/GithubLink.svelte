<!--
  GithubLink: the GitHub mark, linking to the dtab repository. Sits in the slide and playground headers.
-->
<script>
  import Icon from "@iconify/svelte";
  import github from "@iconify-icons/mdi/github";

  const DTAB_REPO = "https://github.com/RyannDaGreat/dtab";
</script>

<a href={DTAB_REPO} target="_blank" rel="noopener" title="dtab on GitHub" aria-label="dtab on GitHub">
  <Icon icon={github} />
</a>

<style>
  a {
    display: grid;
    color: var(--faint);
    font-size: var(--icon-size);
    transition: color var(--overview-ms) var(--overview-ease);
  }
  a:hover {
    color: var(--fg);
  }
</style>
