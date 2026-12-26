import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { load } from "../src/load.js";
import { MARK, escape } from "../src/svg.js";
import { ACTION, isReleased } from "../src/release.js";
import { readCardList } from "../src/card-list.js";
import { assertXml, data, draw } from "./helpers.js";

const cards = await load("cards"), services = await load("services");
const here = (path) => new URL(`../${path}`, import.meta.url);

for (const [folder, all] of [["cards", cards], ["services", services]]) for (const one of all) test(`${folder}/${one.id} has its file, tests and docs`, () => {
  for (const path of [`${folder}/${one.id}.js`, `test/${folder}/${one.id}.test.js`, `docs/${folder}/${one.id}.md`]) assert.ok(existsSync(here(path)), `${path} is missing`);
  assert.ok(one.name);
});

for (const card of cards) {
  test(`${card.id} says in its docs every option it has`, () => {
    const docs = readFileSync(here(`docs/cards/${card.id}.md`), "utf8");
    for (const option of card.options) assert.ok(docs.includes(`\`${option}\``), `${option} is not in the docs`);
  });
  test(`${card.id} is valid, marked and always the same`, () => {
    const svg = draw(card);
    assertXml(svg);
    assert.ok(svg.includes(MARK));
    assert.equal(draw(card), svg);
    assert.match(svg, /prefers-color-scheme:dark/);
  });
  test(`${card.id} escapes the name and every option`, () => {
    const bad = `"><script>alert('1')</script>&\u0000`, change = data();
    change.user.name = bad;
    change.repositories.forEach((one) => one.languages.forEach((language) => { language.name += bad; language.color = bad; }));
    for (const svg of [draw(card, {}, change), draw(card, Object.fromEntries(card.options.map((option) => [option, bad])), change)]) {
      assertXml(svg);
      assert.doesNotMatch(svg, /<script|\u0000/);
    }
  });
  test(`${card.id} can draw an account with nothing in it`, () => {
    const change = data();
    Object.assign(change.user, { name: null, followers: 0, organizations: 0, pullRequests: 0, merged: 0, issues: 0, contributedTo: 0, commits: 0, reviews: 0, days: [], years: [] });
    Object.assign(change, { repositories: [], years: [] });
    assertXml(draw(card, {}, change));
  });
  test(`${card.id} survives odd numbers in the options`, () => {
    for (const value of ["-1", "0", "1e9", "abc", "NaN", "Infinity"]) assertXml(draw(card, Object.fromEntries(card.options.filter((option) => !/title|theme|date_format|^repo$/.test(option)).map((option) => [option, value]))));
  });
}

test("every service replaces with a card that exists", () => {
  for (const service of services) assert.ok(cards.some((card) => card.id === service.card), service.id);
});
test("only one service takes each address", () => {
  for (const address of ["https://github-readme-stats.vercel.app/api?username=a", "https://github-readme-stats.vercel.app/api/top-langs/?username=a", "https://github-readme-stats.vercel.app/api/pin/?username=a&repo=b", "https://github-contributor-stats.vercel.app/api?username=a", "https://github-readme-stats.vercel.app/api/wakatime?username=a", "https://streak-stats.demolab.com?user=a", "https://github-profile-trophy.vercel.app/?username=a", "https://github-readme-activity-graph.vercel.app/graph?username=a"]) assert.equal(services.filter((one) => one.matches(new URL(address))).length, 1, address);
});
test("the page waits for the version that can draw a card", () => {
  assert.deepEqual([{}, { since: "0.2.0" }, { since: "0.10.0" }, { since: "1.0.0" }].map((card) => isReleased(card, "0.2.1")), [true, true, false, false]);
  assert.match(ACTION, /# v\d+\.\d+\.\d+$/);
});
test("the texts of escape stay text", () => assert.equal(escape(`<a b="c">&'`), "&#60;a b=&#34;c&#34;&#62;&#38;&#39;"));

test("the list of cards is read", () => {
  const [one, two] = readCardList("\n# mine\nprofile-cards/stats.svg: stats?theme=dark&custom_title=Hi+there%21\n  a/b.svg: streak\n", cards);
  assert.equal(one.file, "profile-cards/stats.svg");
  assert.deepEqual(one.options, { theme: "dark", custom_title: "Hi there!" });
  assert.equal(two.card.id, "streak");
});
for (const [name, text, error] of [
  ["empty", "", /no cards/], ["no card", "a.svg", /not a card/], ["unknown", "a.svg: nope", /no card called "nope".*stats/], ["outside", "../a.svg: stats", /not a valid place/],
  ["absolute", "/a.svg: stats", /not a valid place/], ["hidden", ".github/a.svg: stats", /not a valid place/], ["not svg", "README.md: stats", /not a card/], ["twice", "a.svg: stats\nA.svg: streak", /same file/],
]) test(`the list of cards is refused: ${name}`, () => assert.throws(() => readCardList(text, cards), error));
