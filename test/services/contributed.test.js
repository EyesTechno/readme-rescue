import assert from "node:assert/strict";
import { test } from "node:test";
import service from "../../services/contributed.js";
import { found } from "../helpers.js";

test("knows the addresses of the service", () => {
  for (const address of ["https://github-contributor-stats.vercel.app/api?username=a&limit=5&theme=dark&combine_all_yearly_contributions=true", "https://github-contributor-stats.vercel.app/api/?username=a", "https://github-contributor-stats-two.vercel.app/api?username=a"]) assert.ok(found(service, address), address);
});
test("leaves the rest alone", () => {
  for (const address of ["https://github-readme-stats.vercel.app/api?username=a", "https://github-contributor-stats.vercel.app/", "https://example.com/github-contributor-stats/api?username=a"]) assert.ok(!found(service, address), address);
});
