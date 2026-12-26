import assert from "node:assert/strict";
import { test } from "node:test";
import service from "../../services/top-langs.js";
import { found } from "../helpers.js";

test("knows the addresses of the service and its copies", () => {
  for (const address of [
    "https://github-readme-stats.vercel.app/api/top-langs/?username=a",
    "https://github-readme-stats.vercel.app/api/top-langs?username=a",
    "https://github-stats-extended.vercel.app/api/top-langs/?username=a",
  ]) assert.ok(found(service, address), address);
});
test("leaves the rest alone", () => {
  for (const address of [
    "https://github-readme-stats.vercel.app/api?username=a",
    "https://github-profile-summary-cards.vercel.app/api/cards/repos-per-language?username=a",
  ]) assert.ok(!found(service, address), address);
});
