// Comma lists in keys with spaces and line breaks, and the comma-at-the-end break, on the deck's deltatab.
import dtab from "deltatab";
const run = (t) => { try { return "OK " + JSON.stringify(dtab.parse(t)); } catch (e) { return "ERR " + e.message.split("\n")[0].slice(0, 90); } };
const CASES = {
  noSpaces: "a,b,c\tsize .5",
  spaces: "a, b, c\tsize .5",
  lastKeySpaces: "s\tx, y, z .5",
  newlines: "a,\nb,\nc\tsize .5",
  newlinesValue: "s\tx,\ny,\nz .5",
  trailingCommaEOF: "a,",
  trailingCommaValue: "a, .5",
  trailingCommaTab: "a,\tsize .5",
  commaThenComment: "a,\n b\nc x",
  lineAfterIsIndented: "a,\n\tb x",
};
for (const [k, t] of Object.entries(CASES)) console.log(k.padEnd(20), run(t));
for (const t of ["size\tx, y, z, .5", "cube1, cube2,\tsize .5", "admins, alice, bob", "cube1,\ncube2,\ncube3,\ncube4\tsize\tx, y, z .5"]) console.log(JSON.stringify(t).padEnd(40), run(t));
console.log(run("cube1,\ncube2\n\tsize 2\n\tcolor red"));
