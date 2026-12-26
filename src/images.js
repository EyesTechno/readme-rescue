// Finds the addresses of the images in a README, each with its place in the text.

const blank = (text) => text.replace(/[^\r\n]/g, " ");
const entities = (text) => text.replace(/&(?:amp|#38|#x26);/gi, "&");

// Hides what GitHub does not show as an image: comments and code. The length stays the same.
export function hideCode(text) {
  let result = "", fence = null;
  for (const line of text.split(/(?<=\n)/)) {
    const mark = /^(?: {0,3}(?:>|[-*+]|\d+[.)]) ?)* {0,3}(`{3,}|~{3,})(.*)/.exec(line);
    if (fence) {
      if (mark && mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) fence = null;
      result += blank(line);
    } else if (mark && !(mark[1][0] === "`" && mark[2].includes("`"))) {
      fence = mark[1];
      result += blank(line);
    } else result += line;
  }
  return result
    .replace(/<!--(?:[\s\S]*?-->|[\s\S]*$)/g, blank)
    .replace(/(?<!`)(`+)(?!`)((?:(?!\r?\n[ \t]*\r?\n)[\s\S])*?[^`])\1(?!`)/g, (all, ticks, inside) => (/<(?:img|source)\b/i.test(inside) && inside.includes("\n") ? all : blank(all)));
}

// The place of the "[" that opens the brackets closed at "end", or -1.
export function opening(text, end) {
  let depth = 0;
  for (let i = end; i >= 0 && end - i < 2000; i--) {
    if (text[i] === "]" && text[i - 1] !== "\\") depth++;
    if (text[i] === "[" && text[i - 1] !== "\\" && --depth === 0) return i;
  }
  return -1;
}

// In "(address)", the address ends at the first bracket that it did not open.
function balanced(address) {
  let depth = 0;
  for (let i = 0; i < address.length; i++) {
    if (address[i] === "(") depth++;
    if (address[i] === ")" && --depth < 0) return address.slice(0, i);
  }
  return address;
}

export function findImages(readme) {
  const text = hideCode(readme), found = new Map();
  // "seen" is the address that GitHub asks for.
  const add = (start, raw, markdown = false, seen = raw) => { if (/^https?:\/\//i.test(raw)) found.set(start, { start, end: start + raw.length, url: entities(markdown ? raw.replace(/\\([!-/:-@[-`{-~])/g, "$1") : raw), ...(seen !== raw && { seen: entities(seen) }) }); };

  // ![alt](address)
  for (const match of text.matchAll(/\]\([ \t]*(?:\r?\n[ \t]*)?<?(?=https?:\/\/)/gi)) {
    const open = opening(text, match.index), start = match.index + match[0].length;
    if (open > 0 && text[open - 1] === "!" && text[open - 2] !== "\\") add(start, balanced(/[^\s<>]+/.exec(text.slice(start, start + 4000))[0]), true);
  }

  // <img src="address"> and <source srcset="address 2x">
  for (const tag of text.matchAll(/<(?:img|source)\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi)) {
    for (const match of tag[0].matchAll(/\s(src|srcset)\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/gi)) {
      const quoted = /^["']/.test(match[2]), value = quoted ? match[2].slice(1, -1) : match[2];
      const start = tag.index + match.index + match[0].length - match[2].length + (quoted ? 1 : 0);
      if (match[1].toLowerCase() === "src") add(start + value.length - value.trimStart().length, value.trim());
      // In "srcset", GitHub cuts an address at its first comma, but it is only one for the browser.
      else for (const part of value.matchAll(/\S+/g)) add(start + part.index, part[0].replace(/,$/, ""), false, part[0].split(",")[0]);
    }
  }

  // [name]: address, when "name" is only used for images
  for (const match of text.matchAll(/^ {0,3}\[([^\]\r\n]+)\]:[ \t]*<?(https?:\/\/[^\s<>]+)/gim)) {
    const name = match[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const uses = [...text.matchAll(new RegExp(`(!?)(?:\\[[^\\[\\]]*\\])?\\[${name}\\](?![(:\\[])`, "gi"))];
    if (uses.length && uses.every((use) => use[1])) add(match.index + match[0].length - match[2].length, match[2], true);
  }
  return [...found.values()].sort((a, b) => a.start - b.start);
}
