import assert from "node:assert/strict";
import { test } from "node:test";
import { examine } from "../src/rescue.js";

test("the other broken images are in the order of the README, not of the answers", async () => {
  const addresses = ["https://a.b/slowest", "https://a.b/slow", "https://a.b/works", "https://a.b/fast"];
  const readme = addresses.map((address) => `![](${address})`).join("\n");
  // Each image is asked for at its own address, and the first one is the last to answer.
  const images = new Map(addresses.map((address) => [address, address]));
  const waits = { "https://a.b/slowest": 40, "https://a.b/slow": 20 };
  const check = async (address) => {
    await new Promise((done) => setTimeout(done, waits[address] ?? 0));
    return address.endsWith("works") ? "works" : "broken";
  };

  const profile = { owner: "octocat", readme, images };
  const { rest } = await examine(profile, { services: [], cards: [], check });
  assert.deepEqual(rest, ["https://a.b/slowest", "https://a.b/slow", "https://a.b/fast"]);
});
