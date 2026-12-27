import assert from "node:assert/strict";
import { test } from "node:test";
import card from "../../cards/stats.js";
import { data, draw, texts } from "../helpers.js";

test("shows the five numbers and the rank", () => {
  assert.deepEqual(texts(draw(card)), [
    "octocat's GitHub stats",
    "Total stars",
    "128",
    "Commits, last year",
    "640",
    "Pull requests",
    "87",
    "Issues",
    "31",
    "Contributed to, last year",
    "12",
    "A",
  ]);
});
test("counts all the commits, or those of a year", () => {
  const change = data();
  change.years = [
    { year: 2025, commits: 100, days: [] },
    { year: 2026, commits: 640, days: [] },
  ];
  assert.ok(
    texts(draw(card, { include_all_commits: "true" }, change))
      .join()
      .includes("Total commits,740"),
  );
  assert.ok(
    texts(draw(card, { commits_year: "2025" }, change))
      .join()
      .includes("Commits in 2025,100"),
  );
  assert.ok(
    texts(draw(card, { commits_year: "2019" }, change))
      .join()
      .includes("Commits in 2019,0"),
  );
  assert.deepEqual(card.needs({}), ["repositories"]);
  assert.deepEqual(card.needs({ include_all_commits: "true" }), ["repositories", "years"]);
});
test("hides and adds numbers", () => {
  const shown = texts(
    draw(card, {
      hide: "issues,contribs",
      hide_rank: "true",
      hide_title: "true",
      show: "reviews,prs_merged,prs_merged_percentage,discussions_started,discussions_answered",
    }),
  );
  assert.deepEqual(
    shown.filter((_, i) => i % 2 === 0),
    [
      "Total stars",
      "Commits, last year",
      "Pull requests",
      "Merged pull requests",
      "Merged",
      "Reviews, last year",
      "Discussions started",
      "Discussions answered",
    ],
  );
  assert.ok(shown.includes("85.06%"));
});
test("leaves out the stars of a repository", () =>
  assert.ok(
    texts(draw(card, { exclude_repo: "one" }))
      .join()
      .includes("Total stars,32"),
  ));
test("shortens the numbers unless told not to", () => {
  const change = data();
  change.user.issues = 12345;
  assert.ok(texts(draw(card, {}, change)).includes("12.3k"));
  assert.ok(texts(draw(card, { number_format: "long" }, change)).includes("12,345"));
});
test("uses the colours of the theme and the ones of the address", () => {
  const svg = draw(card, { theme: "radical", title_color: "ffffff", hide_border: "true" });
  assert.match(svg, /\.back\{fill:#141321\}/);
  assert.match(svg, /\.title\{fill:#ffffff\}/);
  assert.doesNotMatch(svg, /prefers-color-scheme|border-line"/);
});
test("a gradient with a colour in the place of its angle is not turned, as in the original", () =>
  assert.equal(draw(card, { bg_color: "00008b,4b0082,2e0854" }), draw(card, { bg_color: "0,4b0082,2e0854" })));
test("shows the icons only if asked", () => {
  assert.doesNotMatch(draw(card), /icon-line" fill/);
  assert.equal(draw(card, { show_icons: "true" }).match(/icon-line" fill/g).length, 5);
});
test("shows the percentage of the rank if asked, and the letter with the logo it does not have", () => {
  const percentile = draw(card, { rank_icon: "percentile" });
  assert.deepEqual(texts(percentile).slice(-2), ["Top", "24.8%"]);
  assert.match(percentile, /Rank: top 24\.8%/);
  assert.equal(texts(draw(card, { rank_icon: "github" })).at(-1), "A");
  assert.deepEqual(
    ["default", "percentile", "github"].map((value) => card.accepts("rank_icon", value)),
    [true, true, false],
  );
});
test("gives the short numbers the digits asked for", () => {
  const change = data();
  change.user.issues = 12399;
  const issues = (number_precision) => texts(draw(card, { number_precision }, change))[8];
  assert.deepEqual(["0", "1", "2", "7", "x"].map(issues), ["12k", "12.3k", "12.39k", "12.39k", "12.3k"]);
  assert.equal(texts(draw(card, { number_precision: "2" }, change))[2], "128");
});
test("nobody is in the top 0.0%", () => {
  const change = data();
  Object.assign(change.user, { commits: 9e4, pullRequests: 9e4, issues: 9e4, reviews: 9e4, followers: 9e6 });
  change.repositories[0].stars = 9e6;
  assert.equal(texts(draw(card, { rank_icon: "percentile" }, change)).at(-1), "0.1%");
});
