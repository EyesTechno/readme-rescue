import assert from "node:assert/strict";
import { test } from "node:test";
import card, { trophies } from "../../cards/trophies.js";
import { NOW, data, draw, texts } from "../helpers.js";

const ranks = (change) => Object.fromEntries(trophies(change, NOW).map((one) => [one.id, one.rank]));

test("gives the ranks of the original", () => {
  assert.deepEqual(ranks(data()), {
    Stars: "AAA",
    Commits: "AAA",
    PullRequest: "AA",
    Followers: "A",
    Issues: "A",
    Reviews: "A",
    Experience: "A",
    Repositories: "C",
  });
  const change = data();
  Object.assign(change.user, { followers: 1000, pullRequests: 999, issues: 0, commits: 1900, private: 100 });
  const got = ranks(change);
  assert.deepEqual([got.Followers, got.PullRequest, got.Issues, got.Commits], ["SSS", "SS", "?", "SS"]);
});
test("shows the secret ones only to who has them", () => {
  const change = data();
  assert.equal(ranks(change).OGUser, undefined);
  Object.assign(change.user, { createdAt: "2008-05-01T00:00:00Z", organizations: 3 });
  const got = ranks(change);
  for (const id of ["OGUser", "AncientUser", "LongTimeUser", "Organizations"]) assert.equal(got[id], "SECRET", id);
  assert.equal(got.Joined2020, undefined);
});
test("the bar is what is left for the next rank", () => {
  const stars = trophies(data(), NOW).find((one) => one.id === "Stars");
  assert.equal(stars.progress, 0.28);
});
test("filters by title and rank, also with a dash to leave out", () => {
  const titles = (options) => texts(draw(card, options)).filter((one) => /^[A-Z][a-z]/.test(one));
  assert.deepEqual(titles({ title: "Stars,Followers" }), ["Stars", "Followers"]);
  assert.ok(!titles({ title: "-Stars" }).includes("Stars"));
  assert.deepEqual(titles({ rank: "AAA" }), ["Stars", "Commits"]);
  assert.ok(!titles({ rank: "-C,-AAA" }).includes("Repositories"));
  assert.deepEqual(texts(draw(card, { title: "Nothing" })), ["No trophies"]);
});
test("the size follows the columns, the rows and the gaps", () => {
  const size = (options) => /width="(\d+)" height="(\d+)"/.exec(draw(card, options)).slice(1).map(Number);
  assert.deepEqual(size({}), [880, 110]);
  assert.deepEqual(size({ column: "3", "margin-w": "10", "margin-h": "5" }), [350, 340]);
  assert.deepEqual(size({ column: "3", row: "1" }), [330, 110]);
  assert.deepEqual(size({ column: "-1" }), [880, 110]);
});
test("can go without background and frame", () => {
  assert.doesNotMatch(draw(card, { "no-bg": "true", "no-frame": "true" }), /class="back|border-line"/);
});
