import assert from "node:assert/strict";
import { test } from "node:test";
import service from "../../services/stats.js";
import { found } from "../helpers.js";

test("knows the addresses of the service and its copies", () => {
  for (const address of [
    "https://github-readme-stats.vercel.app/api?username=a",
    "https://github-readme-stats.vercel.app/api/?username=a",
    "https://github-readme-stats-two-psi-45.vercel.app/api?username=a",
    "https://denvercoder1-github-readme-stats.vercel.app/api?username=a",
    "https://github-readme-stats.example.dev/api?username=a",
    "https://github-stats-extended.vercel.app/api?username=a",
  ]) assert.ok(found(service, address), address);
});
test("leaves the rest alone", () => {
  for (const address of [
    "https://github-readme-stats.vercel.app/api/pin/?username=a&repo=b",
    "https://github-readme-stats.vercel.app/api/top-langs/?username=a",
    "https://github-readme-stats.vercel.app/api/wakatime?username=a",
    "https://github-contributor-stats.vercel.app/api?username=a",
    "https://example.com/github-readme-stats/api?username=a",
  ]) assert.ok(!found(service, address), address);
});
