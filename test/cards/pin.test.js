import assert from "node:assert/strict";
import { test } from "node:test";
import card, { wrap } from "../../cards/pin.js";
import { width } from "../../src/measure.js";
import { assertXml, data, draw, texts } from "../helpers.js";

function pin(repository, options = {}) {
  const change = data();
  Object.assign(change.repository, { name: "tool" }, repository);
  return draw(card, options, change);
}

test("shows the name, the description, the language, the stars and the forks", () =>
  assert.deepEqual(texts(pin({ stars: 1999, forks: 7 })), [
    "tool",
    "The description of the repository",
    "JavaScript",
    "1.9k",
    "7",
  ]));
test("the owner is only shown if asked", () => assert.equal(texts(pin({}, { show_owner: "true" }))[0], "octocat/tool"));
test("says when it is archived or a template", () => {
  assert.ok(texts(pin({ archived: true, template: true })).includes("Archived"));
  assert.ok(texts(pin({ template: true })).includes("Template"));
});
test("a repository without description or language has a card", () =>
  assert.deepEqual(texts(pin({ description: "", language: null, stars: 0, forks: 0 })), [
    "tool",
    "No description",
    "0",
    "0",
  ]));
test("escapes what the repository says", () => {
  const bad = `"><script>&\u0000`;
  const svg = pin(
    { name: bad, owner: bad, description: bad, language: { name: bad, color: bad } },
    { show_owner: "true" },
  );
  assertXml(svg);
  assert.doesNotMatch(svg, /<script|\u0000/);
});
test("breaks the description in up to three lines", () => {
  const long = "word ".repeat(80);
  for (const text of [long, "字".repeat(200), "x".repeat(300), `short ${"y".repeat(200)}`]) {
    const lines = wrap(text, 13, 350, 3);
    assert.equal(lines.length, 3);
    for (const line of lines) assert.ok(width(line, 13) <= 350, line);
    assert.match(lines[2], /…$/);
  }
  assert.deepEqual(wrap("one two", 13, 350, 3), ["one two"]);
  assert.equal(
    texts(pin({ description: long }, { description_lines_count: "1" })).filter((one) => one.startsWith("word")).length,
    1,
  );
});
test("two cards with the same number of lines have the same height", () => {
  const height = (svg) => /height="(\d+)"/.exec(svg)[1];
  const twoLines = (description) => pin({ description }, { description_lines_count: "2" });
  assert.equal(height(twoLines("short")), height(twoLines("word ".repeat(80))));
});
