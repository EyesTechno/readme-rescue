// Finds the addresses of the images in a README, each with its place in the text.

// An HTML tag, also with ">" inside of a quoted value: <img alt="a > b">
export const TAG_END = /(?:[^<>"']|"[^"]*"|'[^']*')*>/.source;

const FURTHEST_BRACKET = 2000;
const LONGEST_ADDRESS = 4000;

const blank = (text) => text.replace(/[^\r\n]/g, " ");
const readEntities = (text) => text.replace(/&(?:amp|#38|#x26);/gi, "&");
// In Markdown, "\_" is "_".
const readEscapes = (text) => text.replace(/\\([!-/:-@[-`{-~])/g, "$1");
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The marks that open or close a block of code, also inside of quotes and lists: "> - ```js"
const FENCE = /^ {0,3}(?:(?:>|[-*+]|\d+[.)]) {0,4})*(?<mark>`{3,}|~{3,})(?<rest>.*)/;

function hideBlocks(text) {
  let result = "";
  let open = null;
  for (const line of text.split(/(?<=\n)/)) {
    const { mark, rest } = FENCE.exec(line)?.groups ?? {};
    const isCode = open !== null;
    if (isCode) {
      const isEnd = mark?.[0] === open[0] && mark.length >= open.length && !rest.trim();
      if (isEnd) open = null;
    } else if (mark && !(mark[0] === "`" && rest.includes("`"))) {
      open = mark;
    }
    result += isCode || open ? blank(line) : line;
  }
  return result;
}

// Also the ones that never end.
const COMMENT = /<!--(?:[\s\S]*?-->|[\s\S]*$)/g;
// `code` or ``code``, with no empty line inside.
const INLINE_CODE = /(?<!`)(`+)(?!`)((?:(?!\r?\n[ \t]*\r?\n)[\s\S])*?[^`])\1(?!`)/g;

// Hides what GitHub does not show as an image: comments and code. The length stays the same.
export function hideCode(text) {
  return hideBlocks(text)
    .replace(COMMENT, blank)
    .replace(INLINE_CODE, (all, ticks, inside) => {
      const isHtml = /<(?:img|source)\b/i.test(inside) && inside.includes("\n");
      return isHtml ? all : blank(all);
    });
}

// The place of the "[" that opens the brackets closed at "end", or -1.
export function opening(text, end) {
  let depth = 0;
  for (let i = end; i >= 0 && end - i < FURTHEST_BRACKET; i--) {
    if (text[i - 1] === "\\") continue;
    if (text[i] === "]") depth++;
    if (text[i] === "[") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// In "(address)", the address ends at the first bracket that it did not open.
function balanced(address) {
  let depth = 0;
  for (let i = 0; i < address.length; i++) {
    if (address[i] === "(") depth++;
    if (address[i] === ")") depth--;
    if (depth < 0) return address.slice(0, i);
  }
  return address;
}

// The functions below give { start, raw }, the place of an address and how it is written.
// "seen" is there when GitHub asks for another address.

// ![alt](address)
function* inMarkdown(text) {
  for (const match of text.matchAll(/\]\([ \t]*(?:\r?\n[ \t]*)?<?(?=[^\s<>)])/g)) {
    const bracket = opening(text, match.index);
    const isImage = bracket > 0 && text[bracket - 1] === "!" && text[bracket - 2] !== "\\";
    if (!isImage) continue;
    const start = match.index + match[0].length;
    const [address] = /[^\s<>]+/.exec(text.slice(start, start + LONGEST_ADDRESS));
    yield { start, raw: balanced(address), isMarkdown: true };
  }
}

const IMAGE_TAG = new RegExp(`<(?:img|source)\\b${TAG_END}`, "gi");
const ADDRESS_ATTRIBUTE = /\s(src|srcset)\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/gi;

// "address 2x, address 600w", from "start". GitHub cuts an address at its first comma, but it is only one for the
// browser.
function* inSrcset(value, start) {
  for (const part of value.matchAll(/\S+/g)) {
    const isSize = /^[\d.]+[xw],?$/.test(part[0]);
    if (isSize) continue;
    yield { start: start + part.index, raw: part[0].replace(/,$/, ""), seen: part[0].split(",")[0] };
  }
}

// <img src="address"> and <source srcset="address 2x">
function* inHtml(text) {
  for (const tag of text.matchAll(IMAGE_TAG)) {
    for (const attribute of tag[0].matchAll(ADDRESS_ATTRIBUTE)) {
      const [all, name, written] = attribute;
      const isQuoted = /^["']/.test(written);
      const value = isQuoted ? written.slice(1, -1) : written;
      const start = tag.index + attribute.index + all.length - written.length + (isQuoted ? 1 : 0);
      if (name.toLowerCase() === "src") {
        yield { start: start + value.length - value.trimStart().length, raw: value.trim() };
      } else {
        yield* inSrcset(value, start);
      }
    }
  }
}

// [name]: address, when "name" is only used for images
function* inDefinitions(text) {
  for (const match of text.matchAll(/^ {0,3}\[([^\]\r\n]+)\]:[ \t]*<?(https?:\/\/[^\s<>]+)/gim)) {
    const [all, name, raw] = match;
    // "![name]" and "![alt][name]", or the same without "!" for a link.
    const use = new RegExp(`(!?)(?:\\[[^\\[\\]]*\\])?\\[${escapeRegExp(name)}\\](?![(:\\[])`, "gi");
    const uses = [...text.matchAll(use)];
    const isImage = uses.length > 0 && uses.every(([, mark]) => mark);
    if (isImage) yield { start: match.index + all.length - raw.length, raw, isMarkdown: true };
  }
}

// Each image is { start, end, url }, with "seen" if GitHub asks for another address. The "url" of a file of the
// repository is its path.
export function findImages(readme) {
  const text = hideCode(readme);
  const found = new Map();
  for (const { start, raw, seen = raw, isMarkdown } of [...inMarkdown(text), ...inHtml(text), ...inDefinitions(text)]) {
    if (!raw) continue;
    const image = { start, end: start + raw.length, url: readEntities(isMarkdown ? readEscapes(raw) : raw) };
    if (seen !== raw) image.seen = readEntities(seen);
    found.set(start, image);
  }
  return [...found.values()].sort((a, b) => a.start - b.start);
}
