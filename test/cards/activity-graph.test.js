import assert from "node:assert/strict";
import { test } from "node:test";
import card, { pick, scale } from "../../cards/activity-graph.js";
import { NOW, data, draw, texts } from "../helpers.js";

test("draws the last 31 days, or as many as asked", () => {
  assert.equal(pick(data(), {}, NOW).length, 31);
  assert.equal(pick(data(), { days: "7" }, NOW).length, 7);
  assert.equal(pick(data(), { days: "500" }, NOW).length, 90);
  assert.equal(draw(card).match(/<circle/g).length, 31);
});
test("today only counts once it has something", () => {
  const change = data();
  change.user.days.at(-1).count = 0;
  assert.equal(pick(change, {}, NOW).at(-1).date, "2026-12-25");
});
test("draws between two dates, and ignores them if they make no sense", () => {
  const between = pick(data(), { from: "2026-03-01", to: "2026-03-10" }, NOW);
  assert.deepEqual([between.length, between[0].date, between.at(-1).date], [10, "2026-03-01", "2026-03-10"]);
  assert.equal(pick(data(), { from: "2026-03-10", to: "2026-03-01" }, NOW).length, 31);
  assert.equal(pick(data(), { from: "2026-13-01", to: "x" }, NOW).length, 31);
});
test("the scale has round steps and room for the highest day", () => {
  for (const [most, step, top] of [[0, 1, 1], [3, 1, 3], [5, 1, 5], [12, 5, 15], [100, 20, 100], [743, 200, 800]]) assert.deepEqual(scale(most), { step, top });
});
test("honours the title, the grid, the area and the size", () => {
  assert.equal(texts(draw(card, { custom_title: "Mine" }))[0], "Mine");
  assert.doesNotMatch(draw(card, { grid: "false" }), /opacity="\.15"/);
  assert.match(draw(card, { area: "true" }), /class="area"/);
  assert.match(draw(card, { height: "250" }), /width="1200" height="250"/);
});
test("the title takes the colour of the texts, as in the original", () => {
  assert.match(draw(card, { bg_color: "000000", color: "ff8800" }), /\.title\{fill:#ff8800\}/);
});
