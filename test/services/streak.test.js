import assert from "node:assert/strict";
import { test } from "node:test";
import service from "../../services/streak.js";
import { found } from "../helpers.js";

test("knows the addresses of the service and its copies", () => {
  for (const address of [
    "https://streak-stats.demolab.com?user=a",
    "https://streak-stats.demolab.com/?user=a",
    "http://github-readme-streak-stats.herokuapp.com?user=a",
    "https://nirzak-streak-stats.vercel.app/?user=a",
  ]) assert.ok(found(service, address), address);
});
test("leaves the rest alone", () => {
  for (const address of [
    "https://github-readme-streak-stats.herokuapp.com/demo/?user=a",
    "https://example.com/streak-stats?user=a",
  ]) assert.ok(!found(service, address), address);
});
