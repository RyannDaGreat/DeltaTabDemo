import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

/* GitHub Pages serves a project site from /<repo>/, and Vite bakes asset URLs in at build time.
   The Pages workflow passes PAGES_BASE; local dev uses "/". */
export default defineConfig({
  base: process.env.PAGES_BASE ?? "/",
  plugins: [svelte()],
});
