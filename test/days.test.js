import assert from "node:assert/strict";
import { test } from "node:test";
import { format, isDate, move, today, until, weekday } from "../src/days.js";
import { rank } from "../src/rank.js";

test("moves over months, years and leap days", () =>
  assert.deepEqual(
    [move("2026-12-31", 1), move("2024-03-01", -1), weekday("2026-12-26")],
    ["2027-01-01", "2024-02-29", 6],
  ));
test("knows a real date", () =>
  assert.deepEqual(["2026-02-28", "2026-02-30", "26-1-1", "", undefined].map(isDate), [
    true,
    false,
    false,
    false,
    false,
  ]));
test("today depends on the time zone, and a bad one is ignored", () => {
  const now = new Date("2026-12-26T23:30:00Z");
  assert.deepEqual(
    [today(now), today(now, "Asia/Tokyo"), today(now, "Nowhere")],
    ["2026-12-26", "2026-12-27", "2026-12-26"],
  );
});
test("leaves out the days to come, unless tomorrow already has something", () => {
  const days = [
    ["2026-12-25", 1],
    ["2026-12-26", 0],
    ["2026-12-27", 0],
  ].map(([date, count]) => ({ date, count }));
  assert.equal(until(days, "2026-12-26").length, 2);
  days[2].count = 3;
  assert.equal(until(days, "2026-12-26").length, 3);
  assert.equal(until([...days, ...days], "2026-12-26").length, 3);
});
test("formats dates", () => {
  assert.equal(format("2026-05-04", "M j[, Y]", "2026-12-26"), "May 4");
  assert.equal(format("2025-05-04", "M j[, Y]", "2026-12-26"), "May 4, 2025");
  assert.equal(format("2025-05-04", "[Y.]n.j", "2026-12-26"), "2025.5.4");
  assert.equal(format("2025-05-04", "d/m/y F", "2026-12-26"), "04/05/25 May");
});
test("the rank is the one of github-readme-stats", () => {
  const none = { commits: 0, pullRequests: 0, issues: 0, reviews: 0, stars: 0, followers: 0 };
  assert.deepEqual(rank(none), { level: "C", top: 100 });
  assert.equal(rank({ commits: 250, pullRequests: 50, issues: 25, reviews: 2, stars: 50, followers: 10 }).level, "B+");
  assert.equal(
    rank({ commits: 1e6, pullRequests: 1e6, issues: 1e6, reviews: 1e6, stars: 1e9, followers: 1e9 }).level,
    "S",
  );
});
