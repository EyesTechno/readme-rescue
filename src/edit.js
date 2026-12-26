// Changes pieces of a README and leaves every other byte as it was.
import { TAG_END, hideCode, opening } from "./images.js";

// What is left of a line when its image goes, and shows nothing. A lonely <br> would also turn the Markdown below
// into plain text.
const EMPTY = /^\s*(?:#{1,6}\s*)?(?:<br\s*\/?>\s*)*$/i;
const CODE = /^(?: {4}|\t)/;

const lineStart = (text, place) => text.lastIndexOf("\n", place - 1) + 1;
// The place of the end of a line, before or after its "\n".
const lineEnd = (text, place) => {
  const end = text.indexOf("\n", place);
  return end < 0 ? text.length : end;
};
const nextLine = (text, place) => Math.min(text.length, lineEnd(text, place) + 1);

// Lines after an edit with "remove". They go if nothing is left: an empty line would close the HTML around it.
function tidy(before, after) {
  if (EMPTY.test(after)) return "";
  // Four spaces at the start, left by what is gone, would make code.
  if (CODE.test(after) && !CODE.test(before)) return /^\s*/.exec(before)[0] + after.trimStart();
  return after;
}

// "edits" are { start, end, text, remove }. Gives the new README and the lines that changed, before and after.
export function edit(readme, edits) {
  const waiting = edits.toSorted((a, b) => a.start - b.start);
  const changes = [];
  let result = "";
  let done = 0;
  while (waiting.length) {
    // The whole lines of the next edit, with the others that touch them.
    const start = lineStart(readme, waiting[0].start);
    let end = start;
    let after = "";
    let at = start;
    let isRemoved = false;
    while (waiting.length && (waiting[0].start < end || end === start)) {
      const one = waiting.shift();
      after += readme.slice(at, one.start) + one.text;
      at = one.end;
      isRemoved ||= Boolean(one.remove);
      end = Math.max(end, nextLine(readme, one.end));
    }
    after += readme.slice(at, end);
    const before = readme.slice(start, end);
    if (isRemoved) after = tidy(before, after);
    changes.push({ before, after });
    result += readme.slice(done, start) + after;
    done = end;
  }
  return { readme: result + readme.slice(done), changes };
}

// How Markdown reads a line that opens a block: a tag alone, or one of these, makes HTML until the next empty line.
// The rest is a paragraph.
const TAG = new RegExp(`^\\s*<${TAG_END}\\s*$`);
const BLOCK = /^\s*<(?:!--|\/?(?:center|details|div|h[1-6r]|li|ol|p|summary|table|tbody|td|th|thead|tr|ul)\b)/i;
const isHtml = (line) => TAG.test(line) || BLOCK.test(line);

// A title, a line across the page or a comment: a block of one line.
const ALONE = /^ {0,3}(?:#{1,6}(?:\s|$)|(?:[-*_]\s*){3,}$|<!--.*-->\s*$)/;

// Only images, with their links.
const IMAGES = new RegExp(
  "^\\s*(?:(?:" +
    [
      /!?\[[^\[\]]*\]\([^()]*\)/.source, // ![alt](address)
      /\[!\[[^\[\]]*\]\([^()]*\)\]\([^()]*\)/.source, // [![alt](address)](link)
      `<${TAG_END}`,
    ].join("|") +
    ")\\s*)+$",
);

// Whether the block of a line is still read in the same way when the line changes to "rest", or goes if there is none.
// If the first line of a block is another one, Markdown could show as text, or text as code.
function keepsBlock(readme, start, end, rest) {
  const isGone = rest === undefined;
  const now = isGone ? /^\r?\n?([^\r\n]*)/.exec(readme.slice(end))[1] : rest;
  let first = readme.slice(start, end);
  if (!now.trim() || (isGone && ALONE.test(first))) return true;

  // The first line of the block. The images above can go too.
  const above = readme.slice(0, start).split(/\r?\n/).slice(0, -1);
  while (above.length && above.at(-1).trim() && !ALONE.test(above.at(-1))) {
    first = above.pop();
    const hasOnlyImages = /!\[|<img\b/i.test(first) && IMAGES.test(first);
    if (!hasOnlyImages) return true;
  }
  if (isHtml(first)) return isHtml(now);
  if (!isGone) return !isHtml(now);
  // A block below ends a paragraph anyway, but a tag alone does not.
  return BLOCK.test(now) || (!TAG.test(now) && !CODE.test(now));
}

const IMG_TAG = new RegExp(`^<img\\b${TAG_END}`, "i");
const BEFORE_ADDRESS = /\]\([ \t]*(?:\r?\n[ \t]*)?<?$/;
// The rest of ![alt](address "title")
const AFTER_ADDRESS = /^>?(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)/;

// The functions below give the piece of a text around something as [start, end], or null.

// The image that has an address: a tag, or ![alt](address).
function aroundImage(text, { start, end }) {
  const before = text.slice(0, start);
  const open = before.lastIndexOf("<img");
  const tag = open < 0 ? null : IMG_TAG.exec(text.slice(open));
  if (tag && open + tag[0].length > end) return [open, open + tag[0].length];

  const bracket = BEFORE_ADDRESS.exec(before);
  const close = AFTER_ADDRESS.exec(text.slice(end));
  const left = bracket ? opening(text, bracket.index) : -1;
  if (left < 1 || text[left - 1] !== "!" || !close) return null;
  return [left - 1, end + close[0].length];
}

// The Markdown link around a piece, if it has nothing else.
function aroundLink(text, [from, to]) {
  const isLinked = /(?<!\\)\[\s*$/.test(text.slice(0, from)) && /^\s*\]/.test(text.slice(to));
  if (!isLinked) return [from, to];
  const link = /^\s*\]\([^()\s]*(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/.exec(text.slice(to));
  return link && [text.slice(0, from).lastIndexOf("["), to + link[0].length];
}

const LINK_TAG = new RegExp(`<a\\b${TAG_END}\\s*$`, "i");
const LONGEST_LINK_TAG = 2000;

// The same with <a>.
function aroundLinkTag(text, [from, to]) {
  const open = LINK_TAG.exec(text.slice(Math.max(0, from - LONGEST_LINK_TAG), from));
  const close = /^\s*<\/a\s*>/i.exec(text.slice(to));
  return open && close ? [from - open[0].length, to + close[0].length] : [from, to];
}

// An image inside <picture> is one of several, and the others would stay.
const isInPicture = (text, place) => text.lastIndexOf("<picture", place) > text.lastIndexOf("</picture", place);

// Whether a piece that has a whole line or more can go.
function canGoAlone(readme, start, end) {
  // The line below cannot be one that turns the text above into a title.
  const isUnderline = /^ {0,3}(?:=+|-+)[ \t]*(?:\r?\n|$)/.test(readme.slice(end + 1));
  return keepsBlock(readme, start, end) && !isUnderline;
}

// Whether a piece of a line can go, when "rest" is what stays of it.
function canGoFromLine(readme, [from, to], start, end, rest) {
  const startsWithTag = (text) => /^\s*</.test(text);
  if (readme.slice(from, to).includes("\n")) return false;
  // A line that now starts with a tag can be read as HTML until the next empty one.
  if (startsWithTag(rest) && !startsWithTag(readme.slice(start, end))) return false;
  if (!keepsBlock(readme, start, end, rest)) return false;
  // "**" with nothing inside is text, and a lonely dash makes a title of the line above.
  const isEmphasis = /[*_~]/.test(readme[from - 1]) && readme[from - 1] === readme[to];
  const isLonelyMark = /^\s*(?:[-+*]|\d+[.)])\s*$/.test(rest);
  const above = readme.slice(0, start).split("\n").at(-2);
  return !isEmphasis && !(isLonelyMark && above?.trim());
}

// The piece to take out so an image goes, with the link that has only that image. Null if it cannot be done without
// touching something else.
export function removal(readme, image) {
  const text = hideCode(readme);
  const itself = aroundImage(text, image);
  if (!itself || isInPicture(text, itself[0])) return null;
  const linked = aroundLink(text, itself);
  if (!linked) return null;
  const [from, to] = aroundLinkTag(text, linked);

  const start = lineStart(readme, from);
  const end = lineEnd(readme, to);
  const rest = readme.slice(start, from) + readme.slice(to, end);
  const canGo = EMPTY.test(rest)
    ? canGoAlone(readme, start, end)
    : canGoFromLine(readme, [from, to], start, end, rest);
  return canGo ? { start: from, end: to, text: "", remove: true } : null;
}
