// Which of enter, space, tab change meaning in JSON, YAML, NestedText? Each case parsed by the real parser.
import { load } from "nestedtext";
import YAML from "yaml";
const run = (f, t) => { try { return "OK " + JSON.stringify(f(t)); } catch (e) { return "ERR " + e.message.split("\n")[0].slice(0, 60); } };
const CASES = [
  ["json raw enter in string", JSON.parse, '{"a": "x\ny"}'],
  ["json raw tab in string", JSON.parse, '{"a": "x\ty"}'],
  ["json spaces/enters between", JSON.parse, '{\n  "a" :\n 1 }'],
  ["yaml tab indent", YAML.parse, "a:\n\tb: 1"],
  ["yaml no space after colon", YAML.parse, "a:1"],
  ["yaml space after colon", YAML.parse, "a: 1"],
  ["yaml indent changes meaning", YAML.parse, "a:\nb: 1"],
  ["nt tab indent", load, "a:\n\tb: 1"],
  ["nt no space after colon", load, "a:1"],
  ["nt dash no space", load, "-x"],
  ["nt tab after colon", load, "a:\t1"],
  ["nt tab inside value", load, "a: x\ty"],
];
for (const [name, f, t] of CASES) console.log(name.padEnd(30), run(f, t));
