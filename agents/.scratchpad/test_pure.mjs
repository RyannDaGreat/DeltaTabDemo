// Runs the @example lines of the pure textanim modules as assertions.
import { markWhitespace, insertCaret, recolorJsonContainerKeys, markSelection, paintSpans, colorRanges, exactOffsets } from "../../src/textanim/tokens.js";
import { typingFrames, editHunk, alignToLines, blockComment, lineSpan, mergeDeletions } from "../../src/textanim/typing.js";
import { textExtent, firstChangedLine, followScroll, clampScroll } from "../../src/textanim/fit.js";
import { prettyJson, inlineJson } from "../../src/prettyjson.js";
import { editSteps, alignLines, pairScore, lineSimilarity, effectiveMode, onlyMoves, reindentOnly, mirroredSteps, brokenSteps } from "../../src/textanim/steps.js";
import { parseDeck, crossesSetting, settingValue, groupSections, partRange, DEFAULT_SETTINGS, parsePart, scrollLine, replaceSlideDtab } from "../../src/deck.js";
import { nativeScalars, previewText, leadingComments } from "../../src/preview.js";
import { vec3, cssColor, sceneFromData, lerpColor, easeInOut, blendCubes } from "../../src/scene/state.js";
import fs from "fs";
const mods = { exactOffsets, colorRanges, replaceSlideDtab, vec3, cssColor, sceneFromData, lerpColor, easeInOut, blendCubes, paintSpans, scrollLine, mirroredSteps, brokenSteps, reindentOnly, leadingComments, onlyMoves, nativeScalars, previewText, clampScroll, markWhitespace, insertCaret, recolorJsonContainerKeys, markSelection, typingFrames, editHunk, alignToLines, blockComment, lineSpan, mergeDeletions, textExtent, firstChangedLine, followScroll, clampScroll, prettyJson, inlineJson, editSteps, alignLines, pairScore, lineSimilarity, effectiveMode, parseDeck, crossesSetting, settingValue, groupSections, partRange, DEFAULT_SETTINGS, parsePart };
let fails = 0, n = 0;
for (const f of ["textanim/tokens.js", "textanim/typing.js", "textanim/fit.js", "prettyjson.js", "textanim/steps.js", "deck.js", "preview.js", "scene/state.js"]) {
  const lines = fs.readFileSync(new URL("../../src/" + f, import.meta.url), "utf8").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/@example (.*?)(?:\s\/\/ (.*))?$/);
    if (!m) continue;
    const expr = m[1], expected = m[2] ?? lines[i + 1].match(/^\s*\*\s*\/\/ (.*)$/)[1];
    const got = new Function(...Object.keys(mods), "return " + expr)(...Object.values(mods));
    const want = new Function("return " + expected)();
    n++;
    if (JSON.stringify(got) !== JSON.stringify(want)) { fails++; console.log("FAIL", f, expr, "\n got ", JSON.stringify(got), "\n want", JSON.stringify(want)); }
  }
}
console.log(`${n - fails}/${n} examples pass`);
process.exit(fails ? 1 : 0);
