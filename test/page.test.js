import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { NAMES, TEXTS } from "../page/i18n.js";

// The same names with the type of each text, which can be a function or have others in it.
function shape(value) {
  if (typeof value !== "object") return typeof value;
  return Object.fromEntries(Object.entries(value).map(([key, inside]) => [key, shape(inside)]));
}

// A text as it is shown, with numbers that are easy to find.
function write(text) {
  if (typeof text === "function") return text("7001", "7002", "7003");
  return typeof text === "string" ? text : Object.values(text).join();
}

test("every language has every text", () => {
  for (const texts of Object.values(TEXTS)) assert.deepEqual(shape(texts), shape(TEXTS.en));
});

test("the picture for links is there, with the size that the page says", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
  const html = read("index.html").toString();
  const get = (name) => new RegExp(`property="og:image${name}" content="([^"]+)"`).exec(html)[1];
  const png = read(get("").replace("https://eyestechno.github.io/readme-rescue/", ""));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [Number(get(":width")), Number(get(":height"))]);
});

test("every language says the same things: numbers, names and the button of GitHub", () => {
  assert.deepEqual(Object.keys(NAMES), Object.keys(TEXTS));
  for (const [language, texts] of Object.entries(TEXTS)) {
    for (const key of Object.keys(TEXTS.en)) {
      const text = write(texts[key]);
      const same = write(TEXTS.en[key]).match(/700\d|README|Commit changes/g) ?? [];
      assert.ok(text.trim(), `${language}.${key}`);
      for (const word of same) assert.ok(text.includes(word), `${language}.${key} does not have "${word}"`);
    }
  }
});
