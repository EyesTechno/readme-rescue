import assert from "node:assert/strict";
import { test } from "node:test";
import card, { languages } from "../../cards/top-langs.js";
import { data, draw, texts } from "../helpers.js";

const repository = (name, sizes, fork = false) => ({ name, fork, stars: 0, languages: Object.entries(sizes).map(([language, size]) => ({ name: language, color: null, size })) });
const shares = (list, options = {}) => languages(list, options).map((one) => `${one.name} ${one.share.toFixed(1)}`);

test("adds up the repositories and leaves out the forks", () => {
  const list = [repository("a", { C: 60, Go: 10 }), repository("b", { Go: 30 }), repository("c", { PHP: 900 }, true)];
  assert.deepEqual(shares(list), ["C 60.0", "Go 40.0"]);
  assert.deepEqual(shares(list, { exclude_repo: "a" }), ["Go 100.0"]);
  assert.deepEqual(shares(list, { hide: "c, Rust" }), ["Go 100.0"]);
  assert.deepEqual(shares(list, { size_weight: "0", count_weight: "1" }), ["Go 66.7", "C 33.3"]);
});
test("the order of equal languages is always the same", () => assert.deepEqual(shares([repository("a", { Z: 1, A: 1 })]), shares([repository("a", { A: 1, Z: 1 })])));
test("shows as many as asked, 5 in a list and 6 in compact", () => {
  assert.equal(draw(card).match(/%<\/text>/g).length, 5);
  assert.equal(draw(card, { layout: "compact" }).match(/%<\/text>/g).length, 6);
  assert.equal(draw(card, { langs_count: "2" }).match(/%<\/text>/g).length, 2);
});
test("the shares are of the languages shown", () => {
  const total = texts(draw(card, { langs_count: "3" })).filter((one) => one.endsWith("%")).reduce((sum, one) => sum + parseFloat(one), 0);
  assert.ok(Math.abs(total - 100) < 0.02);
});
test("says when there is no code", () => {
  const change = data();
  change.repositories = [];
  assert.ok(texts(draw(card, {}, change)).includes("No public code yet"));
});
