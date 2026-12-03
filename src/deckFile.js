/*
 * Linking the deck to a file on this computer (File System Access API: Chrome and Edge).
 */

const PICKER = { types: [{ description: "dtab deck", accept: { "text/plain": [".dtab"] } }] };

/** Query (reads window). Whether this browser can link a file (Chrome and Edge can; Safari and Firefox cannot). */
export const FILE_ACCESS = typeof window !== "undefined" && "showSaveFilePicker" in window;

/** Command (opens the browser's save dialog). The file to save the deck to. Rejects with AbortError if cancelled. */
export function pickSaveFile() {
  return window.showSaveFilePicker({ suggestedName: "deck.dtab", ...PICKER });
}

/** Command (opens the browser's open dialog). The deck file to load. Rejects with AbortError if cancelled. */
export async function pickOpenFile() {
  const [handle] = await window.showOpenFilePicker(PICKER);
  return handle;
}

/** Query (reads the file). The file's text. */
export async function readText(handle) {
  return (await handle.getFile()).text();
}

/** Query (reads permission). Whether the page may write the file without asking. */
export async function canWrite(handle) {
  return (await handle.queryPermission({ mode: "readwrite" })) === "granted";
}

/** Command (may show a permission prompt; needs a click). Asks to write the file; true if allowed. */
export async function askWrite(handle) {
  return (await handle.requestPermission({ mode: "readwrite" })) === "granted";
}

/** Command (writes the file). Replaces the file's contents with `text`. */
export async function writeText(handle, text) {
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
}
