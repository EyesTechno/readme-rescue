import assert from "node:assert/strict";
import { test } from "node:test";
import t from "../page/texts/en.js";
import { load } from "../src/load.js";
import { cardNotes } from "../src/notes.js";
import { findCards } from "../src/rewrite.js";

const cards = await load("cards");
const services = await load("services");
const API = "https://github-readme-stats.vercel.app/api";

function notesOf(address) {
  const [card] = findCards(`![](${address})`, { services, cards, owner: "octocat" });
  return cardNotes(card, "octocat", t);
}

test("says that a card has the numbers of somebody else, but not that a repository is of somebody else", () => {
  assert.deepEqual(notesOf(`${API}?username=hubot`), ["This card is about hubot."]);
  assert.deepEqual(notesOf(`${API}/pin/?username=github&repo=docs`), []);
  assert.deepEqual(notesOf(`${API}/wakatime?username=hubot`), []);
});
