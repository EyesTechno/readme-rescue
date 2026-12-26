import assert from "node:assert/strict";
import { test } from "node:test";
import service from "../../services/trophies.js";
import { found } from "../helpers.js";

test("knows the addresses of the service and its copies", () => {
  for (const address of [
    "https://github-profile-trophy.vercel.app/?username=a",
    "https://github-profile-trophy.vercel.app?username=a",
    "https://github-profile-trophy-mine.vercel.app/?username=a",
    "https://github-trophies.vercel.app/?username=a",
  ]) assert.ok(found(service, address), address);
});
test("leaves the rest alone", () => {
  for (const address of [
    "https://github.com/ryo-ma/github-profile-trophy",
    "https://github-profile-trophy.vercel.app/api?username=a",
  ]) assert.ok(!found(service, address), address);
});
