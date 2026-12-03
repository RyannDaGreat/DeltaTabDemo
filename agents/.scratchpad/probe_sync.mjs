// Reproduces the morph's key matching for 34 -> 35's first step outside the browser.
import fs from "fs";
import { createHighlighter } from "shiki";
import { toKeyedTokens, syncTokenKeys } from "shiki-magic-move/core";
const grammar = JSON.parse(fs.readFileSync(new URL("../../node_modules/deltatab/vscode/syntaxes/dtab.tmLanguage.json", import.meta.url)));
const h = await createHighlighter({ themes: ["github-dark"], langs: [{ ...grammar, name: "dtab" }] });
const keyed = (code) => toKeyedTokens(code, h.codeToTokens(code, { lang: "dtab", theme: "github-dark" }).tokens);
const a = "cube\n\tcolor red\n\t size 2", b = "\n" + a;
const from = keyed(a), to = syncTokenKeys(from, keyed(b), { enhanceMatching: false }).to;
console.log("kept", to.tokens.filter((t) => from.tokens.some((s) => s.key === t.key)).length, "of", to.tokens.length);
console.log(from.tokens.map((t) => [t.content, t.offset]).slice(0, 6), to.tokens.map((t) => [t.content, t.offset]).slice(0, 6));
const c = "x\ncube\n\tcolor red", d = "x\n\ncube\n\tcolor red";
const t2 = syncTokenKeys(keyed(c), keyed(d), { enhanceMatching: false }).to;
console.log("middle insert kept", t2.tokens.filter((t) => keyed(c).tokens.some((s) => s.key === t.key)).length);
// With offsets recomputed from the token contents (each token starts where the previous one ended):
const fixed = (k) => { let o = 0; return { ...k, tokens: k.tokens.map((t) => ({ ...t, offset: (o += t.content.length) - t.content.length })) }; };
const keyedFixed = (code) => fixed(keyed(code));
for (const [x, y] of [[a, b], [c, d]]) {
  const f = keyedFixed(x), t = syncTokenKeys(f, keyedFixed(y), { enhanceMatching: false }).to;
  console.log("FIXED kept", t.tokens.filter((tk) => f.tokens.some((s) => s.key === tk.key)).length, "of", f.tokens.length, "old tokens");
}
