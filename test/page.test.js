import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { NAMES, TEXTS } from "../page/i18n.js";

const shape = (value) => (typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, shape(one)])) : typeof value);
test("every language has every text", () => { for (const texts of Object.values(TEXTS)) assert.deepEqual(shape(texts), shape(TEXTS.en)); });

test("the picture for links is there, with the size that the page says", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url)), html = read("index.html").toString();
  const get = (name) => new RegExp(`property="og:image${name}" content="([^"]+)"`).exec(html)[1];
  const png = read(get("").replace("https://eyestechno.github.io/readme-rescue/", ""));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [Number(get(":width")), Number(get(":height"))]);
});

test("every language says the same things: numbers, names and the button of GitHub", () => {
  assert.deepEqual(Object.keys(NAMES), Object.keys(TEXTS));
  for (const [language, texts] of Object.entries(TEXTS)) for (const [key, value] of Object.entries(TEXTS.en)) {
    const [mine, english] = [texts[key], value].map((one) => (typeof one === "function" ? one("7001", "7002", "7003") : typeof one === "string" ? one : Object.values(one).join()));
    assert.ok(mine.trim(), `${language}.${key}`);
    for (const word of english.match(/700\d|README|Commit changes/g) || []) assert.ok(mine.includes(word), `${language}.${key} does not have "${word}"`);
  }
});
