import assert from "node:assert/strict";
import { test } from "node:test";
import service from "../../services/wakatime.js";
import { found } from "../helpers.js";

const S = "https://github-readme-stats.vercel.app/api/wakatime";
test("knows the addresses of the service and its copies", () => {
  for (const address of [`${S}?username=a`, `${S}/?username=a&layout=compact`, `${S}?username=a&api_domain=wakatime.com`, "https://github-readme-stats-fast.vercel.app/api/wakatime?username=a"]) assert.ok(found(service, address), address);
});
test("leaves the rest alone", () => {
  for (const address of [`${S}?username=a&api_domain=wakapi.dev`, "https://github-readme-stats.vercel.app/api?username=a", "https://wakatime.com/badge/user/a.svg"]) assert.ok(!found(service, address), address);
});
