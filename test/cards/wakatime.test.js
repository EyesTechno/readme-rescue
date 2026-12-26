import assert from "node:assert/strict";
import { test } from "node:test";
import card, { languages, time } from "../../cards/wakatime.js";
import { languageColor } from "../../src/language-colors.js";
import { assertXml, data, draw, texts } from "../helpers.js";

// Draws the card with the seconds of each language. "more" has what else WakaTime says.
function waka(list, options = {}, more = {}) {
  const change = data();
  const all = Object.entries(list).map(([name, seconds]) => ({ name, seconds }));
  Object.assign(change.wakatime, { languages: all }, more);
  return draw(card, options, change);
}

test("writes the time in hours and minutes, never more than there was", () =>
  assert.deepEqual([60, 119, 3600, 3725, 4000000].map(time), ["1 min", "1 min", "1 h", "1 h 2 min", "1,111 h 6 min"]));
test("the languages with more time go first, without those under a minute", () =>
  assert.deepEqual(texts(waka({ Go: 60, C: 7200, PHP: 59 })), ["WakaTime, last 7 days", "C", "2 h", "Go", "1 min"]));
test("hides, limits and shares out the ones that are left", () => {
  const all = {
    visible: true,
    languages: [
      ["C", 300],
      ["Go", 100],
      ["Other", 600],
    ].map(([name, seconds]) => ({ name, seconds })),
  };
  assert.deepEqual(
    languages(all, { hide: "other" }).map((one) => one.share),
    [75, 25],
  );
  assert.deepEqual(
    languages(all, { langs_count: "1" }).map((one) => [one.name, one.share]),
    [["Other", 100]],
  );
});
test("the compact one has the same languages, and the percentage if asked", () => {
  assert.deepEqual(texts(waka({ C: 5400, Go: 1800 }, { layout: "compact", hide_title: "true" })), [
    "C 1 h 30 min",
    "Go 30 min",
  ]);
  assert.deepEqual(texts(waka({ C: 5400, Go: 1800 }, { display_format: "percent", hide_title: "true" })), [
    "C",
    "75.00%",
    "Go",
    "25.00%",
  ]);
});
test("says since when", () =>
  assert.equal(
    texts(waka({ C: 60 }, {}, { range: "all_time", since: "since May 1 2024" }))[0],
    "WakaTime, since May 1 2024",
  ));
test("says why there is nothing", () => {
  assert.ok(texts(waka({})).includes("No coding activity in this time"));
  assert.ok(texts(waka({}, {}, { visible: false })).includes("The languages are not public on WakaTime"));
});
test("escapes what WakaTime says", () => {
  const bad = `"><script>&\u0000`;
  for (const layout of ["normal", "compact"]) {
    const svg = waka({ [bad]: 600, ["x".repeat(200)]: 9e9 }, { layout }, { range: bad, since: bad });
    assertXml(svg);
    assert.doesNotMatch(svg, /<script|\u0000/);
  }
});
test("knows the colours of the languages, also by other names", () =>
  assert.deepEqual(["C++", "c#", "Bash", "nope", "constructor"].map(languageColor), [
    "f34b7d",
    "7355dd",
    languageColor("Shell"),
    undefined,
    undefined,
  ]));
