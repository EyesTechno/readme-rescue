import assert from "node:assert/strict";
import { test } from "node:test";
import card, { streaks } from "../../cards/streak.js";
import { move } from "../../src/days.js";
import { data, draw, texts } from "../helpers.js";

const days = (counts, first = "2026-12-01") => counts.map((count, i) => ({ date: move(first, i), count }));

function lengths(counts, options) {
  const { current, longest, total } = streaks(days(counts), options);
  return [current.length, longest.length, total];
}

test("counts the days in a row", () => {
  assert.deepEqual(lengths([1, 2, 1, 0, 1, 1]), [2, 3, 6]);
  assert.deepEqual(lengths([0, 0]), [0, 0, 0]);
  assert.deepEqual(lengths([]), [0, 0, 0]);
});
test("today without contributions does not break the streak, yesterday does", () => {
  assert.deepEqual(lengths([1, 1, 0]), [2, 2, 2]);
  assert.deepEqual(lengths([1, 1, 0, 0]), [0, 2, 2]);
});
test("the dates are those of the streak", () => {
  const { current, first } = streaks(days([0, 1, 0, 1, 1, 0]));
  assert.deepEqual([current.start, current.end, first], ["2026-12-04", "2026-12-05", "2026-12-02"]);
});
test("an excluded day does not break it", () =>
  assert.deepEqual(lengths([1, 0, 0, 1], { excluded: ["wed", "thu"] }).slice(0, 2), [4, 4]));
test("counts weeks from Sunday", () => {
  // 2026-12-01 is a Tuesday: weeks of Nov 29, Dec 6 and Dec 13.
  assert.deepEqual(lengths([1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], { weekly: true }).slice(0, 2), [2, 2]);
});
test("draws the parts asked for, with the dates as asked", () => {
  const change = data();
  change.years = [{ year: 2026, days: days([1, 1, 0], "2026-12-24") }];
  assert.deepEqual(texts(draw(card, {}, change)), [
    "2",
    "Total contributions",
    "Dec 24 - Present",
    "2",
    "Current day streak",
    "Dec 24 - Dec 25",
    "2",
    "Longest day streak",
    "Dec 24 - Dec 25",
  ]);
  assert.deepEqual(
    texts(draw(card, { hide_total_contributions: "true", hide_longest_streak: "true", date_format: "j/n" }, change)),
    ["2", "Current day streak", "24/12 - 25/12"],
  );
});
test("does not count the days to come", () => {
  const change = data();
  change.years = [{ year: 2026, days: days([1, 1, 0, 0, 0, 0], "2026-12-25") }];
  assert.equal(texts(draw(card, {}, change))[3], "2");
});
test("starts in the year asked for", () => {
  const change = data();
  change.years = [
    { year: 2025, days: days([5], "2025-05-01") },
    { year: 2026, days: days([1], "2026-12-26") },
  ];
  assert.equal(texts(draw(card, { starting_year: "2026" }, change))[0], "1");
});
test("reads the colours by name, as the original", () => {
  const svg = draw(card, { background: "Black", ring: "red", fire: "00ff00", border: "transparent", dates: "nothing" });
  assert.match(svg, /\.back\{fill:#000000\}/);
  assert.match(svg, /\.ring\{fill:#ff0000\}/);
  assert.match(svg, /\.fire\{fill:#00ff00\}/);
  assert.match(svg, /\.border-line\{stroke:#000000;stroke-opacity:0\}/);
  assert.equal(draw(card, { dates: "nothing" }), draw(card));
});
test("a gradient needs its angle, as in the original", () => {
  assert.match(draw(card, { background: "35,4b0082,2e0854" }), /rotate\(35 /);
  assert.equal(draw(card, { background: "00008b,4b0082,2e0854" }), draw(card));
});
test("hides the lines, the ring or the dates when they are transparent", () => {
  const svg = draw(card, { theme: "dark", stroke: "0000", ring: "00000000", dates: "transparent" });
  assert.match(svg, /\.stroke-line\{stroke:#000000;stroke-opacity:0\}/);
  assert.match(svg, /\.ring-line\{stroke:#000000;stroke-opacity:0\}/);
  assert.match(svg, /\.dates\{fill:#000000;fill-opacity:0\}/);
});
test("the height moves the parts to the middle, and has a minimum", () => {
  const tall = draw(card, { card_height: "245" });
  assert.match(tall, /width="495" height="245"/);
  assert.match(tall, /<g transform="translate\(0 25\)">/);
  assert.match(tall, /d="M165 3V192"/);
  assert.match(draw(card, { card_height: "50" }), /height="170"/);
  assert.equal(draw(card, { card_height: "195" }), draw(card));
});
