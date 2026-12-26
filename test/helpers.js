import assert from "node:assert/strict";
import { example } from "../src/example.js";

export const NOW = new Date("2026-12-26T10:00:00Z");
export const data = () => example("octocat", "2026-12-26");
export const draw = (card, options = {}, change = data()) => card.render(change, options, { now: NOW });
export const texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((match) => match[1].replace(/&#(\d+);/g, (all, code) => String.fromCharCode(code)));

// Enough to know that a browser will open it: every tag closes, in order, and no stray "&" or "<".
export function assertXml(svg) {
  const open = [];
  const rest = svg.replace(/<!--[\s\S]*?-->/g, "").replace(/<(\/?)([\w:]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g, (all, end, name, attributes, alone) => {
    const names = [...attributes.matchAll(/([\w:-]+)="/g)].map((match) => match[1].replace(/&#(\d+);/g, (all, code) => String.fromCharCode(code)));
    assert.equal(new Set(names).size, names.length, all);
    if (end) assert.equal(open.pop(), name, all);
    else if (!alone) open.push(name);
    return "";
  });
  assert.deepEqual(open, []);
  assert.doesNotMatch(rest, /<|&(?!#\d+;)/);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
}

export const found = (service, address) => service.matches(new URL(address));
