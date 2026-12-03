# Naming: "burrowing" (each tab on one line steps one level deeper)

The user asked for a smorgasbord of options, with one picked as a placeholder.

## Terms dtab already uses (repos/dtab/README.md)
- **path**: "One line is one path into a tree." "Tabs separate the steps of a path." The act of tabbing deeper = walking a path.
- **wide form / deep form**: the Vim section says `J` "joins the line below with a tab (deep form to wide form)". These are dtab's existing names for horizontal / vertical.

## Precedent in other languages
- **flow style vs block style** (YAML): `{a: {b: c}}` on one line vs indented. Well known to the audience.
- **dotted keys** (TOML): `a.b.c = 1` writes into nested tables. The closest real analogue of a dtab path line.
- **key path** (Apple KVC, JSON Pointer `/a/b/c`, jq `.a.b.c`).

## Invented options
burrowing, drilling, tunneling, chaining, stepping, diving, path-walking, inline nesting, folded/unfolded form, collapsed/expanded form, horizontal/vertical style (user's choice).

## Current choice (placeholder)
Slides say **Vertical / Horizontal** for the layouts (user's words), and **path** for what the tabs do ("each tab steps one level deeper along the path"), because dtab's README already uses it.
Recommendation if one word for the act is wanted: **path** (existing, precise), with "flow vs block" as the comparison a PL audience will recognize.
