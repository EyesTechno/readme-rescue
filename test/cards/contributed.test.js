import assert from "node:assert/strict";
import { test } from "node:test";
import card, { choose } from "../../cards/contributed.js";
import { assertXml, data, draw, texts } from "../helpers.js";

const all = { combine_all_yearly_contributions: "true" };
const names = (options, change = data()) => choose(change, options).map((one) => one.name);
const having = (contributed) => ({ ...data(), contributed });
const one = (name, stars, commits, owner = "acme") => ({ owner, name, stars, commits });

test("those with more stars go first, or those with more commits", () => {
  assert.deepEqual(names(all), ["website", "toolbox", "one", "two", "scripts"]);
  assert.deepEqual(names({ ...all, order_by: "contributions" }), ["one", "two", "toolbox", "website", "scripts"]);
});
test("the own repositories only count with all the years", () =>
  assert.deepEqual(names({}), ["website", "toolbox", "scripts"]));
test("shows as many as asked, and 10 if nothing is", () => {
  const many = having(Array.from({ length: 80 }, (_, i) => one(`r${i}`, i, 1)));
  assert.deepEqual(
    [{}, { limit: "3" }, { limit: "-1" }, { limit: "900" }].map((options) => choose(many, options).length),
    [10, 3, 50, 50],
  );
});
test("equal repositories are always in the same order", () =>
  assert.deepEqual(names({}, having([one("b", 1, 1), one("a", 1, 1)])), ["a", "b"]));
test("says the commits and the stars", () =>
  assert.deepEqual(texts(draw(card, { limit: "1", ...all }, having([one("tool", 1999, 1)]))).slice(1), [
    "acme/tool",
    "1 commit",
    "1.9k",
  ]));
test("long names do not run over the numbers, and nothing gets out as code", () => {
  const svg = draw(card, {}, having([one("<b>&" + "x".repeat(100), 1e6, 123456)]));
  assertXml(svg);
  assert.doesNotMatch(svg, /<b>/);
  assert.match(texts(svg)[1], /…$/);
});
test("says when there is nothing", () => {
  assert.ok(texts(draw(card, all, having([]))).includes("No commits in public repositories yet"));
  assert.ok(
    texts(draw(card, {}, having([one("mine", 1, 1, "octocat")]))).includes(
      "No commits in repositories of other people in the last year",
    ),
  );
});
