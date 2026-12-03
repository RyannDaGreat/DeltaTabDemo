// NestedText facts, checked against the nestedtext parser: comments, keys, inline forms, duplicates, tabs.
import { load } from "nestedtext";
const CASES = {
  endOfLineComment: "phone: 555 # call cell",
  fullLineComment: "# note\nphone: 555",
  keyWithSpaces: "additional roles: board member",
  keyWithColon: "a:b: c",
  keyColonSpace: "time: 10: 30",
  inlineList: "roles: [a, b]",
  inlineListLine: "roles:\n    [a, b]",
  inlineDictLine: "server:\n    {host: 0.0.0.0, port: 8080}",
  inlineCommaInValue: "x:\n    [Topeka, Kansas]",
  duplicateKey: "a: 1\na: 2",
  tabIndent: "a:\n\tb: 1",
  multilineText: "code:\n    > import dtab\n    > print(1)",
  dashValue: "- x\n- y",
  keyItem: ": key: with colon space\n    > value",
};
for (const [name, text] of Object.entries(CASES)) {
  let out;
  try { out = "OK " + JSON.stringify(load(text)); } catch (e) { out = "ERR " + e.message.split("\n")[0]; }
  console.log(name.padEnd(20), out);
}
