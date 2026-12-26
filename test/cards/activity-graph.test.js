import assert from "node:assert/strict";
import { test } from "node:test";
import card, { pick, scale } from "../../cards/activity-graph.js";
import { move } from "../../src/days.js";
import { width } from "../../src/measure.js";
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
  const steps = [0, 3, 5, 12, 100, 743].map((most) => [most, scale(most).step, scale(most).top]);
  assert.deepEqual(steps, [
    [0, 1, 1],
    [3, 1, 3],
    [5, 1, 5],
    [12, 5, 15],
    [100, 20, 100],
    [743, 200, 800],
  ]);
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
test("has bigger texts and fewer dates where the picture is small", () => {
  const svg = draw(card);
  const dates = (name) => svg.match(new RegExp(`class="text axis ${name}"`, "g")).length;
  assert.match(svg, /@media\(max-width:600px\)\{\.axis\{font-size:30px\}/);
  assert.deepEqual([dates("many"), dates("few")], [16, 6]);
});

// The dates under the graph of the last days, as many as "length": { name, middle, date }. "name" is "many" for the
// wide picture and "few" for the small one.
function datesOf(length) {
  const to = "2026-12-26";
  const days = Array.from({ length }, (_, i) => ({ date: move(to, i + 1 - length), count: 1 }));
  const svg = draw(card, { from: days[0].date, to }, { ...data(), years: [{ days }] });
  const found = svg.matchAll(/class="text axis (many|few)" x="([^"]+)"[^>]*>([^<]*)</g);
  return Array.from(found, ([, name, middle, date]) => ({ name, middle: Number(middle), date }));
}

test("every date has its month when they are more than a month apart", () => {
  // The dates are 100 days apart or more from 595 days on in the small picture, and from 1585 in the wide one.
  for (const length of [594, 595, 730, 1584, 1585, 2500]) {
    for (const { date } of datesOf(length)) assert.match(date, /^[A-Z][a-z]{2} \d+$/, `${length} days`);
  }
});
test("the last date does not go over the edge, also with the bigger texts", () => {
  const sizes = { many: 18, few: 30 };
  for (const [name, size] of Object.entries(sizes)) {
    const { middle, date } = datesOf(730).findLast((one) => one.name === name);
    assert.equal(date, "Dec 26");
    assert.ok(middle + width(date, size) / 2 <= 1200, `${name}: ${middle}`);
  }
});
test("a low graph leaves out the numbers that would touch", () => {
  const change = data();
  change.user.days.at(-3).count = 1240;
  const numbers = (height, name) => {
    const found = draw(card, { height }, change).matchAll(new RegExp(`axis side ${name}"[^>]*>([^<]*)<`, "g"));
    return Array.from(found, ([, number]) => number);
  };
  assert.deepEqual(numbers("420", "many"), ["0", "500", "1k", "1.5k"]);
  assert.deepEqual(numbers("420", "few"), ["0", "500", "1k", "1.5k"]);
  assert.deepEqual(numbers("200", "many"), ["0", "1k"]);
  assert.deepEqual(numbers("200", "few"), ["0", "1.5k"]);
});
