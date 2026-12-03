// Which characters change meaning in TOML? Each case parsed by smol-toml (the parser the right pane uses).
import { parse } from "smol-toml";
const run = (t) => { try { return "OK " + JSON.stringify(parse(t), (k, v) => (typeof v === "bigint" ? v + "n" : v)); } catch (e) { return "ERR " + e.message.split("\n")[0].slice(0, 70); } };
const CASES = [
  ["tab indent", "[a]\n\tb = 1"],
  ["no spaces around =", "a=1"],
  ["raw tab in string", 'a = "x\ty"'],
  ["raw enter in string", 'a = "x\ny"'],
  ["two pairs one line", "a = 1 b = 2"],
  ["unquoted string", "a = hello"],
  ["bare key with space", "my key = 1"],
  ["bare key chars", "a-b_c9 = 1"],
  ["dotted key", "a.b = 1"],
  ["comment after value", "a = 1 # note"],
  ["# in a string", 'a = "x#y"'],
  ["date", "a = 1979-05-27"],
  ["underscore number", "a = 1_000"],
  ["hex octal", "a = 0x1F\nb = 0o17"],
  ["inf nan", "a = inf\nb = nan"],
  ["literal string", "a = 'C:\\path'"],
  ["duplicate key", "a = 1\na = 2"],
  ["NO unquoted", "country = NO"],
];
for (const [name, t] of CASES) console.log(name.padEnd(22), run(t));
