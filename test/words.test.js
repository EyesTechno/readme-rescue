import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { languages, speaks, words } from "../src/words.js";
import { load } from "../src/load.js";
import { assertXml, data, draw, texts } from "./helpers.js";

const cards = (await load("cards")).filter((card) => card.options.includes("locale") && card.accepts);
const here = (path) => new URL(path, import.meta.url);
const marks = (text) => text.match(/\{\w+\}/g) ?? [];

test("every language has every text the cards use", async () => {
  const files = await readdir(here("../src/languages/"));
  assert.deepEqual(
    files.sort(),
    Object.keys(languages)
      .map((language) => `${language}.js`)
      .sort(),
  );
  const code = await Promise.all(cards.map(({ id }) => readFile(here(`../cards/${id}.js`), "utf8")));
  // As in t("Issues").
  const used = new Set(Array.from(code.join("\n").matchAll(/\bt\("([^"]+)"/g), ([, key]) => key));
  assert.ok(used.size > 20);
  for (const [language, { months, words: all }] of Object.entries(languages)) {
    assert.deepEqual(Object.keys(all).sort(), [...used].sort(), language);
    for (const [key, text] of Object.entries(all)) assert.deepEqual(marks(text), marks(key), `${language}: ${key}`);
    assert.equal(new Set(months.map((month) => month.slice(0, 3))).size, 12, language);
  }
});
test("knows the languages it has, with or without a country", () => {
  for (const locale of ["es", "ES", "es-MX", "pt_BR", "pt-pt", "en", "en-US"]) assert.ok(speaks(locale), locale);
  for (const locale of ["fr", "", undefined, "constructor", "__proto__", "zh-tw"]) assert.ok(!speaks(locale), locale);
  assert.equal(words("constructor")("Issues"), "Issues");
});
for (const card of cards) {
  test(`${card.id} in another language says so, and an unknown one is English`, () => {
    for (const locale of Object.keys(languages)) {
      const svg = draw(card, { locale });
      assertXml(svg);
      assert.match(svg, new RegExp(` lang="${locale}" `));
    }
    assert.equal(draw(card, { locale: "xx" }), draw(card));
    assert.deepEqual(
      ["es", "xx"].map((value) => card.accepts("locale", value)),
      [true, false],
    );
  });
}
test("writes the numbers and dates of the language", async () => {
  const [stats, streak, languagesCard] = ["stats", "streak", "top-langs"].map((id) =>
    cards.find((card) => card.id === id),
  );
  const change = data();
  change.user.issues = 12345;
  change.years = [
    { year: 2025, days: [{ date: "2025-12-30", count: 12000 }] },
    { year: 2026, days: [{ date: "2026-12-25", count: 345 }] },
  ];
  assert.ok(texts(draw(stats, { locale: "es" }, change)).includes("12,3k"));
  assert.ok(texts(draw(stats, { locale: "pt", number_format: "long" }, change)).includes("12.345"));
  assert.deepEqual(texts(draw(streak, { locale: "es" }, change)).slice(0, 3), [
    "12.345",
    "Contribuciones",
    "30 dic 2025 - hoy",
  ]);
  assert.ok(texts(draw(streak, { locale: "pt", date_format: "F" }, change)).includes("dezembro - hoje"));
  assert.ok(texts(draw(languagesCard, { locale: "es" })).includes("40,31%"));
  assert.equal(texts(draw(stats, { locale: "es" }, change))[0], "Estadísticas de GitHub de octocat");
});
