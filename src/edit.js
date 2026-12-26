// Changes pieces of a README and leaves every other byte as it was.
import { hideCode, opening } from "./images.js";

// What is left of a line when its image goes, and shows nothing. A lonely <br> would also turn the Markdown below into plain text.
const EMPTY = /^\s*(?:#{1,6}\s*)?(?:<br\s*\/?>\s*)*$/i;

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
    changes.push({ before: readme.slice(start, end), after: now });
    result += readme.slice(from, start) + now;
    from = end;
  }
  return { readme: result + readme.slice(from), changes };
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
  if (alone && /^ {0,3}(?:=+|-+)[ \t]*(?:\r?\n|$)/.test(readme.slice(stop + 1))) return null;
  return { start: from, end: to, text: "", remove: true };
}
