/*
 * Colors for code panes. The dtab colors are copied from the dtab repo
 * (repos/dtab/vscode/package.json tokenColorCustomizations, same as dtab.vim),
 * so slides look like the dtab editor plugins. JSON reuses the same key and value
 * colors so the audience can match a dtab key to its JSON key by color.
 */

export const COLORS = {
  bg: "#0d0d0d",
  fg: "#e6e6e6",
  keyObject: "#d787d7",
  keyLeaf: "#5fd7ff",
  value: "#5fafff",
  blockKey: "#ffd75f",
  blockTag: "#d7875f",
  blockText: "#87afd7",
  comment: "#6a6a6a",
  comma: "#8a8a8a",
  error: "#ff6b6b",
  punctuation: "#7a7a7a",
  tabGlyphShown: "#46433d",
  spaceGlyphShown: "#8a6d3b",
  keyword: "#c678dd",
  func: "#61afef",
  string: "#98c379",
  number: "#d19a66",
  variable: "#e06c75",
};

const rule = (scope, foreground, fontStyle) => ({ scope, settings: { foreground, ...(fontStyle && { fontStyle }) } });

/** Shiki theme object (VS Code theme format). */
export const THEME = {
  name: "dtab-dark",
  type: "dark",
  colors: { "editor.background": COLORS.bg, "editor.foreground": COLORS.fg },
  tokenColors: [
    // Generic code, for languages embedded in multiline strings.
    rule(["comment", "punctuation.definition.comment"], COLORS.comment, "italic"),
    rule(["keyword", "storage", "keyword.control"], COLORS.keyword),
    rule(["string", "string.quoted"], COLORS.string),
    rule(["constant.numeric", "constant.language"], COLORS.number),
    rule(["entity.name.function", "support.function", "meta.function-call"], COLORS.func),
    rule(["variable", "variable.other.object"], COLORS.variable),
    rule(["punctuation", "meta.brace"], COLORS.punctuation),
    // JSON: same palette as dtab.
    rule(["support.type.property-name.json", "punctuation.support.type.property-name.json"], COLORS.keyLeaf),
    rule(["string.quoted.double.json", "punctuation.definition.string.begin.json", "punctuation.definition.string.end.json"], COLORS.value),
    rule(["punctuation.separator.dictionary.key-value.json", "punctuation.separator.dictionary.pair.json", "punctuation.separator.array.json",
      "punctuation.definition.dictionary.begin.json", "punctuation.definition.dictionary.end.json",
      "punctuation.definition.array.begin.json", "punctuation.definition.array.end.json"], COLORS.punctuation),
    // dtab: copied from repos/dtab/vscode/package.json.
    rule("entity.name.type.object-key.dtab", COLORS.keyObject),
    rule("entity.name.tag.leaf-key.dtab", COLORS.keyLeaf),
    rule("string.unquoted.value.dtab", COLORS.value),
    rule("entity.name.function.block-key.dtab", COLORS.blockKey),
    rule("entity.other.attribute-name.block-tag.dtab", COLORS.blockTag, "italic"),
    rule("string.unquoted.block.dtab", COLORS.blockText, "italic"),
    rule("invalid.illegal.key.dtab", COLORS.error, "underline"),
    rule("comment.line.dtab", COLORS.comment),
    rule("punctuation.separator.comma.dtab", COLORS.comma),
    // NestedText (preview): dtab's palette, every value a string.
    rule("entity.name.tag.key.nestedtext", COLORS.keyLeaf),
    rule("string.unquoted.value.nestedtext", COLORS.value),
    rule("string.unquoted.block.nestedtext", COLORS.blockText, "italic"),
    rule("comment.line.nestedtext", COLORS.comment),
    rule(["punctuation.separator.list.nestedtext", "punctuation.separator.string.nestedtext"], COLORS.comma),
    rule(["punctuation.separator.key-value.nestedtext", "punctuation.separator.key.nestedtext"], COLORS.punctuation),
  ],
};
