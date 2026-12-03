// Candidate ways to break dtab: what the parser says about each.
import dtab from "deltatab";
const CASES = {
  jsonHabit: "name: Bob",
  quotedKey: '"name" Bob',
  dollarKey: "price$ 5",
  trailingComma: "bob, hi",
  danglingComma: "bob,\n comment\nbilly hi",
  doubleComma: "bob,,billy hi",
  leadingComma: ",bob hi",
  mix: "shopping\n\t, eggs\n\tfirst bread",
  containerToString: "cube\n\tsize 2\ncube red",
  stringToContainer: "cube red\ncube\tsize 2",
  tooDeep: "cube\n\t\tsize 2",
  spacesIndent: "cube\n    size 2",
  spaceInKey: "first name Bob",
  emptyKeyValue: "cube\n\t red",
};
for (const [name, text] of Object.entries(CASES)) {
  let out;
  try { out = "OK " + JSON.stringify(dtab.parse(text)); } catch (e) { out = "ERR " + e.message; }
  console.log(name.padEnd(18), out);
}
