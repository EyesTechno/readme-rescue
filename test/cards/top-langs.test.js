import assert from "node:assert/strict";
import { test } from "node:test";
import card, { languages, slice } from "../../cards/top-langs.js";
import { data, draw, texts } from "../helpers.js";

const repository = (name, sizes, fork = false) => ({
  name,
  fork,
  stars: 0,
  languages: Object.entries(sizes).map(([language, size]) => ({ name: language, color: null, size })),
});
const shares = (list, options = {}) => languages(list, options).map((one) => `${one.name} ${one.share.toFixed(1)}`);

test("adds up the repositories and leaves out the forks", () => {
  const list = [repository("a", { C: 60, Go: 10 }), repository("b", { Go: 30 }), repository("c", { PHP: 900 }, true)];
  assert.deepEqual(shares(list), ["C 60.0", "Go 40.0"]);
  assert.deepEqual(shares(list, { exclude_repo: "a" }), ["Go 100.0"]);
  assert.deepEqual(shares(list, { hide: "c, Rust" }), ["Go 100.0"]);
  assert.deepEqual(shares(list, { size_weight: "0", count_weight: "1" }), ["Go 66.7", "C 33.3"]);
});
test("the order of equal languages is always the same", () =>
  assert.deepEqual(shares([repository("a", { Z: 1, A: 1 })]), shares([repository("a", { A: 1, Z: 1 })])));
test("shows as many as asked, 5 in a list and 6 in compact", () => {
  assert.equal(draw(card).match(/%<\/text>/g).length, 5);
  assert.equal(draw(card, { layout: "compact" }).match(/%<\/text>/g).length, 6);
  assert.equal(draw(card, { langs_count: "2" }).match(/%<\/text>/g).length, 2);
});
test("draws a slice for each language in the donuts and the pie", () => {
  for (const [layout, count, wide] of [
    ["donut", 5, 350],
    ["donut-vertical", 6, 300],
    ["pie", 6, 300],
  ]) {
    const svg = draw(card, { layout });
    assert.equal(svg.match(/<path d=/g).length, count, layout);
    assert.equal(svg.match(/%<\/text>/g).length, count, layout);
    assert.match(svg, new RegExp(`width="${wide}"`));
    assert.doesNotMatch(draw(card, { layout, langs_count: "1" }), /NaN/);
  }
  assert.doesNotMatch(draw(card, { layout: "donut", hide_progress: "true" }), /<path d=/);
});
test("a slice goes clockwise from the top, and a whole one closes", () => {
  assert.equal(slice(100, 100, 50, 0, 0, 0.25), "M100 100L100 50A50 50 0 0 1 135.36 64.64A50 50 0 0 1 150 100z");
  assert.equal(slice(100, 100, 50, 0, 0, 1), "M100 50A50 50 0 0 1 100 150A50 50 0 0 1 100 50z");
  assert.equal(
    slice(100, 100, 50, 30, 0, 1),
    "M100 50A50 50 0 0 1 100 150A50 50 0 0 1 100 50zM100 70A30 30 0 0 0 100 130A30 30 0 0 0 100 70z",
  );
});
test("a colour like the one behind it gets a line around, and the rest do not", () => {
  const change = data();
  change.repositories = [{ ...repository("a", { PowerShell: 3, Go: 2 }) }];
  Object.assign(change.repositories[0].languages[0], { color: "#012456" });
  Object.assign(change.repositories[0].languages[1], { color: "#00ADD8" });
  const lines = (options) => draw(card, options, change).match(/class="text-line"/g)?.length ?? 0;
  assert.equal(lines({ theme: "dark" }), 1);
  assert.equal(lines({ theme: "dark", layout: "compact" }), 2);
  assert.equal(lines({ theme: "dark", layout: "pie" }), 2);
  assert.equal(lines({ bg_color: "ffffff" }), 0);
  assert.match(
    draw(card, { theme: "dark", layout: "pie" }, change),
    /fill="#00add8"\/><path[^>]*fill="#012456" class="text-line"/,
  );
});
test("the shares are of the languages shown", () => {
  const shown = texts(draw(card, { langs_count: "3" })).filter((one) => one.endsWith("%"));
  const total = shown.reduce((sum, one) => sum + parseFloat(one), 0);
  assert.ok(Math.abs(total - 100) < 0.02);
});
test("says when there is no code", () => {
  const change = data();
  change.repositories = [];
  assert.ok(texts(draw(card, {}, change)).includes("No public code yet"));
});
test("shows the bytes if asked", () => {
  assert.deepEqual(texts(draw(card, { stats_format: "bytes", langs_count: "2" })), [
    "Most used languages",
    "JavaScript",
    "50.7 KB",
    "Python",
    "30.2 KB",
  ]);
  assert.ok(texts(draw(card, { stats_format: "bytes", layout: "compact" })).includes("JavaScript 50.7 KB"));
});
