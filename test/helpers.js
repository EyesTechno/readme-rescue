import assert from "node:assert/strict";
import { test } from "node:test";
import { example } from "../src/example.js";

export const NOW = new Date("2026-12-26T10:00:00Z");
export const data = () => example("octocat", "2026-12-26");
export const draw = (card, options = {}, change = data()) => card.render(change, options, { now: NOW });

const readEntities = (text) => text.replace(/&#(\d+);/g, (all, code) => String.fromCharCode(code));
export const texts = (svg) => Array.from(svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g), ([, text]) => readEntities(text));

const COMMENT = /<!--[\s\S]*?-->/g;
const TAG = /<(\/?)([\w:]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g;

// Enough to know that a browser will open it: every tag closes, in order, and no stray "&" or "<".
export function assertXml(svg) {
  const open = [];
  const rest = svg.replace(COMMENT, "").replace(TAG, (tag, end, name, attributes, alone) => {
    const names = Array.from(attributes.matchAll(/([\w:-]+)="/g), ([, attribute]) => attribute);
    assert.equal(new Set(names).size, names.length, `an attribute is twice in ${tag}`);
    if (end) assert.equal(open.pop(), name, tag);
    else if (!alone) open.push(name);
    return "";
  });
  assert.deepEqual(open, []);
  assert.doesNotMatch(rest, /<|&(?!#\d+;)/);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
}

// The two tests that every service has: the addresses it takes, and the ones of others that look like them.
export function testAddresses(service, { known, others }) {
  test("knows the addresses of the service and its copies", () => {
    for (const address of known) assert.ok(service.matches(new URL(address)), address);
  });
  test("leaves the rest alone", () => {
    for (const address of others) assert.ok(!service.matches(new URL(address)), address);
  });
}
