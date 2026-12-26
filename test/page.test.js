import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { TEXTS } from "../page/i18n.js";

const shape = (value) => (typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, shape(one)])) : typeof value);
test("every language has every text", () => { for (const texts of Object.values(TEXTS)) assert.deepEqual(shape(texts), shape(TEXTS.en)); });

test("the picture for links is there, with the size that the page says", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url)), html = read("index.html").toString();
  const get = (name) => new RegExp(`property="og:image${name}" content="([^"]+)"`).exec(html)[1];
  const png = read(get("").replace("https://eyestechno.github.io/readme-rescue/", ""));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [Number(get(":width")), Number(get(":height"))]);
});
