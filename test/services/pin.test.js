import assert from "node:assert/strict";
import { test } from "node:test";
import card from "../../cards/pin.js";
import service from "../../services/pin.js";
import { findCards } from "../../src/rewrite.js";
import { testAddresses } from "../helpers.js";

testAddresses(service, {
  known: [
    "https://github-readme-stats.vercel.app/api/pin/?username=a&repo=b",
    "https://github-readme-stats.vercel.app/api/pin?username=a&repo=b",
    "https://github-readme-stats-sigma-five.vercel.app/api/pin/?repo=b&username=a",
  ],
  others: [
    "https://github-readme-stats.vercel.app/api/pin/?username=a",
    "https://github-readme-stats.vercel.app/api/pin/?username=a&repo=",
    "https://github-readme-stats.vercel.app/api?username=a&repo=b",
    "https://github-readme-stats.vercel.app/api/gist?id=1",
    "https://example.com/api/pin/?username=a&repo=b",
  ],
});

test("keeps the repository and its owner", () => {
  const [one] = findCards(
    "![](https://github-readme-stats.vercel.app/api/pin/?username=acme&repo=tool&theme=dark&show_icons=true&locale=es)",
    { services: [service], cards: [card], owner: "octocat" },
  );
  assert.deepEqual([one.options, one.ignored], [{ username: "acme", repo: "tool", theme: "dark" }, ["locale"]]);
});
