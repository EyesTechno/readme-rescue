// Changes pieces of a README and leaves every other byte as it was.
import { hideCode, opening } from "./images.js";

// What is left of a line when its image goes, and shows nothing. A lonely <br> would also turn the Markdown below into plain text.
const EMPTY = /^\s*(?:#{1,6}\s*)?(?:<br\s*\/?>\s*)*$/i;

const CODE = /^(?: {4}|\t)/;

// "edits" are { start, end, text }. The ones with "remove" also take the lines that are left empty: an empty line would close the HTML around it.
export function edit(readme, edits) {
  const sorted = edits.toSorted((a, b) => a.start - b.start), changes = [];
  let result = "", from = 0;
  while (sorted.length) {
    // The whole lines of the next edit, with the others that touch them.
    const start = readme.lastIndexOf("\n", sorted[0].start - 1) + 1;
    let end = start, now = "", at = start, remove = false;
    while (sorted.length && (sorted[0].start < end || end === start)) {
      const one = sorted.shift(), next = readme.indexOf("\n", one.end);
      now += readme.slice(at, one.start) + one.text;
      at = one.end;
      remove ||= !!one.remove;
      end = Math.max(end, next < 0 ? readme.length : next + 1);
    }
    now += readme.slice(at, end);
    if (remove && EMPTY.test(now)) now = "";
    // Four spaces at the start, left by what is gone, would make code.
    if (remove && CODE.test(now) && !CODE.test(readme.slice(start, end))) now = /^\s*/.exec(readme.slice(start, end))[0] + now.trimStart();
    changes.push({ before: readme.slice(start, end), after: now });
    result += readme.slice(from, start) + now;
    from = end;
  }
  return { readme: result + readme.slice(from), changes };
}

// How Markdown reads a line that opens a block: a tag alone, or one of these, makes HTML until the next empty line. The rest is a paragraph.
const TAG = /^\s*<(?:[^<>"']|"[^"]*"|'[^']*')*>\s*$/, BLOCK = /^\s*<(?:!--|\/?(?:center|details|div|h[1-6r]|li|ol|p|summary|table|tbody|td|th|thead|tr|ul)\b)/i;
const isHtml = (line) => TAG.test(line) || BLOCK.test(line);
const ALONE = /^ {0,3}(?:#{1,6}(?:\s|$)|(?:[-*_]\s*){3,}$|<!--.*-->\s*$)/;
// Only images, with their links.
const IMAGES = /^\s*(?:(?:!?\[[^\[\]]*\]\([^()]*\)|\[!\[[^\[\]]*\]\([^()]*\)\]\([^()]*\)|<(?:[^<>"']|"[^"]*"|'[^']*')*>)\s*)+$/;

// If the first line of a block changes, or goes and the next one is the first, the rest has to be read in the same way. If not, Markdown would show as text, or text as code.
function holds(readme, first, stop, rest) {
  const now = rest ?? /^\r?\n?([^\r\n]*)/.exec(readme.slice(stop))[1], above = readme.slice(0, first).split(/\r?\n/).slice(0, -1);
  let line = readme.slice(first, stop);
  if (!now.trim() || (rest === undefined && ALONE.test(line))) return true;
  // The images above can go too.
  while (above.length && above.at(-1).trim() && !ALONE.test(above.at(-1))) {
    line = above.pop();
    if (!/!\[|<img\b/i.test(line) || !IMAGES.test(line)) return true;
  }
  if (isHtml(line)) return isHtml(now);
  // A block below ends a paragraph anyway, but a tag alone does not.
  return rest === undefined ? BLOCK.test(now) || (!TAG.test(now) && !CODE.test(now)) : !isHtml(now);
}

// The piece to take out so an image goes, with the link that has only that image. Null if it cannot be done without touching something else.
export function removal(readme, { start, end }) {
  const text = hideCode(readme), before = text.slice(0, start);
  let from, to;
  const open = before.lastIndexOf("<img");
  const tag = open < 0 ? null : /^<img\b(?:[^<>"']|"[^"]*"|'[^']*')*>/i.exec(text.slice(open));
  if (tag && open + tag[0].length > end) [from, to] = [open, open + tag[0].length];
  else {
    const bracket = /\]\([ \t]*(?:\r?\n[ \t]*)?<?$/.exec(before), close = /^>?(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)/.exec(text.slice(end));
    const left = bracket ? opening(text, bracket.index) : -1;
    if (left < 1 || text[left - 1] !== "!" || !close) return null;
    [from, to] = [left - 1, end + close[0].length];
  }
  // An image inside <picture> is one of several, and the others would stay.
  if (text.lastIndexOf("<picture", from) > text.lastIndexOf("</picture", from)) return null;
  if (/(?<!\\)\[\s*$/.test(text.slice(0, from)) && /^\s*\]/.test(text.slice(to))) {
    const link = /^\s*\]\([^()\s]*(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/.exec(text.slice(to));
    if (!link) return null;
    from = text.slice(0, from).lastIndexOf("[");
    to += link[0].length;
  }
  const anchor = /<a\b(?:[^<>"']|"[^"]*"|'[^']*')*>\s*$/i.exec(text.slice(Math.max(0, from - 2000), from)), closing = /^\s*<\/a\s*>/i.exec(text.slice(to));
  if (anchor && closing) [from, to] = [from - anchor[0].length, to + closing[0].length];
  // Over several lines, only if it is alone in them. And the line below cannot be one that turns the text above into a title.
  const first = readme.lastIndexOf("\n", from - 1) + 1, last = readme.indexOf("\n", to), stop = last < 0 ? readme.length : last;
  const rest = readme.slice(first, from) + readme.slice(to, stop), alone = EMPTY.test(rest);
  if (!alone && readme.slice(from, to).includes("\n")) return null;
  // A line that now starts with a tag can be read as HTML until the next empty one.
  if (!alone && /^\s*</.test(rest) && !/^\s*</.test(readme.slice(first, stop))) return null;
  if (!holds(readme, first, stop, alone ? undefined : rest)) return null;
  if (!alone) {
    // "**" with nothing inside is text, and a lonely dash makes a title of the line above.
    if (/[*_~]/.test(readme[from - 1]) && readme[from - 1] === readme[to]) return null;
    if (/^\s*(?:[-+*]|\d+[.)])\s*$/.test(rest) && readme.slice(0, first).split("\n").at(-2)?.trim()) return null;
  }
  if (alone && /^ {0,3}(?:=+|-+)[ \t]*(?:\r?\n|$)/.test(readme.slice(stop + 1))) return null;
  return { start: from, end: to, text: "", remove: true };
}
