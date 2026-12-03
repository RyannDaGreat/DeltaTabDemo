import dtab from "deltatab";

/**
 * Pure function. Parses dtab text into data, pretty JSON, or the parser's error message.
 *
 * @param {string} text - dtab source
 * @returns {{text: string, data: any, json: string|null, error: string|null}}
 *
 * @example parseResult("name Bob").json // '{\n  "name": "Bob"\n}'
 * @example parseResult("a x\na\tb y").error // "dtab line 2: cannot replace a string with a container"
 */
export function parseResult(text) {
  try {
    const data = dtab.parse(text); // throws on invalid dtab; the message is shown to the user
    return { text, data, json: JSON.stringify(data, null, 2), error: null };
  } catch (e) {
    return { text, data: null, json: null, error: e.message };
  }
}
