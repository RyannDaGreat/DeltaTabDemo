<!--
  GithubLink: the GitHub mark, linking to the dtab repository. Sits in the slide and playground headers.
-->
<script>
  import { siGithub } from "simple-icons";

  const DTAB_REPO = "https://github.com/RyannDaGreat/dtab";
</script>

<a href={DTAB_REPO} target="_blank" rel="noopener" title="dtab on GitHub" aria-label="dtab on GitHub">
  <svg viewBox="0 0 24 24"><path d={siGithub.path} /></svg>
</a>

<style>
  a {
    display: grid;
    color: var(--faint);
    transition: color var(--overview-ms) var(--overview-ease);
  }
  a:hover {
    color: var(--fg);
  }
  svg {
    width: var(--icon-size);
    height: var(--icon-size);
    fill: currentColor;
  }
</style>
