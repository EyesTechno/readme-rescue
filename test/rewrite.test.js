import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { readCardList } from "../src/card-list.js";
import { findImages, hideCode } from "../src/images.js";
import { LIVE } from "../src/live.js";
import { load } from "../src/load.js";
import { asOwn, canBeOwn, findCards, move, ownPictures, rewrite } from "../src/rewrite.js";
import { addCards, readWorkflow, workflow } from "../src/workflow.js";

const cards = await load("cards");
const services = await load("services");
const S = "https://github-readme-stats.vercel.app/api?username=octocat";
const LANGUAGES = S.replace("api?", "api/top-langs/?");
const urls = (text) => findImages(text).map((one) => one.url);
const find = (text, owner = "octocat") => findCards(text, { services, cards, owner });
const change = (text, options) => rewrite(text, find(text), options);

test("finds the images of Markdown and HTML", () => {
  assert.deepEqual(urls("![a](https://a.b/1)"), ["https://a.b/1"]);
  assert.deepEqual(urls('[![a [b]](https://a.b/1 "title")](https://c.d)'), ["https://a.b/1"]);
  assert.deepEqual(urls("![](https://a.b/1)|![](https://a.b/2)|"), ["https://a.b/1", "https://a.b/2"]);
  assert.deepEqual(urls("![](<https://a.b/1>) ![](https://a.b/(2)) ![](\n  https://a.b/3)"), [
    "https://a.b/1",
    "https://a.b/(2)",
    "https://a.b/3",
  ]);
  assert.deepEqual(urls("![](https://a.b/?x=1\\&y=2)"), ["https://a.b/?x=1&y=2"]);
  assert.deepEqual(urls(`<img\n  alt="a > b's" src = 'https://a.b/?x=1&amp;y=2' width=3><img src=https://a.b/2 />`), [
    "https://a.b/?x=1&y=2",
    "https://a.b/2",
  ]);
  assert.deepEqual(urls(`<source media="x" srcset="https://a.b/1?h=a,b 1x, https://a.b/2 2x">`), [
    "https://a.b/1?h=a,b",
    "https://a.b/2",
  ]);
  assert.deepEqual(
    findImages('<source srcset="https://a.b/1?h=a,b&amp;c=d 1x">').map(({ url, seen }) => [url, seen]),
    [["https://a.b/1?h=a,b&c=d", "https://a.b/1?h=a"]],
  );
  assert.equal(findImages('<source srcset="https://a.b/1, https://a.b/2 2x">')[0].seen, undefined);
  assert.deepEqual(urls("![one][pic]\n\n[pic]: https://a.b/1"), ["https://a.b/1"]);
});
test("does not take links, comments or code", () => {
  for (const text of [
    "[a](https://a.b/1)",
    "https://a.b/1",
    "\\![a](https://a.b/1)",
    "<a href='https://a.b/1'>",
    "<!-- ![](https://a.b/1) -->",
    "<!-- ![](https://a.b/1)",
    "```\n![](https://a.b/1)\n```",
    "~~~md\n```\n![](https://a.b/1)\n~~~",
    "- ```\n  ![](https://a.b/1)\n  ```",
    "`![](https://a.b/1)`",
    "`` ` ![](https://a.b/1) ``",
    "[one][pic] ![two][pic]\n\n[pic]: https://a.b/1",
  ])
    assert.deepEqual(urls(text), [], text);
});
test("a lonely backtick does not hide what comes later", () => {
  assert.deepEqual(urls("a ` b\n\n![](https://a.b/1) ` c"), ["https://a.b/1"]);
  assert.deepEqual(urls("<p>`</p>\n<img src='https://a.b/1'>\n<p>`</p>"), ["https://a.b/1"]);
});
test("a long line of dashes or quotes is read at once", { timeout: 5000 }, () => {
  for (const mark of ["- ", "* ", "> "])
    assert.equal(findImages(`${mark.repeat(5000)}\n![](https://a.com/x.svg)`).length, 1);
  assert.deepEqual(findImages("> - ```\n> ![](https://a.com/x.svg)\n> ```\n"), []);
});
test("hiding code keeps the length and the lines", () => {
  const text = "a\r\n```\r\ncode ñ 😀\r\n```\r\n<!-- x\n-->`y`";
  assert.equal(hideCode(text).length, text.length);
  assert.equal(hideCode(text).replace(/[^\r\n]/g, ""), text.replace(/[^\r\n]/g, ""));
});
test("large and strange texts do not take long", () => {
  const start = performance.now();
  for (const part of ["[", "`"]) findImages(part.repeat(50000));
  for (const part of ["![](", "` a ", "<img ", "<!--"]) findImages(part.repeat(20000));
  findImages("](https://a.b/".repeat(8000));
  assert.ok(performance.now() - start < 4000, `${performance.now() - start} ms`);
});

test("only the addresses change, byte for byte", () => {
  const text = [
    "\ufeff# Hi 👋\r\n\r\n",
    `[![Stats](${S}&show_icons=true&theme=dark)](https://github.com/octocat)  \r\n`,
    `<img height="180" src="${LANGUAGES}&amp;layout=compact" >\n`,
    "![mine](https://example.com/cat.png)\n",
    `<!-- ![](${S}) -->\n\tend`,
  ].join("");
  const result = change(text);
  const expected = text
    .replace(`${S}&show_icons=true&theme=dark`, "profile-cards/stats.svg")
    .replace(`${LANGUAGES}&amp;layout=compact`, "profile-cards/top-langs.svg");
  assert.equal(result.readme, expected);
  assert.deepEqual(result.list, [
    "profile-cards/stats.svg: stats?show_icons=true&theme=dark",
    "profile-cards/top-langs.svg: top-langs?layout=compact",
  ]);
});
test("a README without known cards is not changed", () =>
  assert.equal(change("![](https://example.com/a.svg)").readme, "![](https://example.com/a.svg)"));
test("the same card twice is one file, and another one gets a number", () => {
  const { readme, list } = change(`![](${S}) ![](${S}) ![](${S}&theme=dark)`);
  assert.equal(readme, "![](profile-cards/stats.svg) ![](profile-cards/stats.svg) ![](profile-cards/stats-2.svg)");
  assert.equal(list.length, 2);
});
test("a card for only the light or the dark mode stays so", () => {
  const { readme, list } = change(
    `![](${S}&theme=dark#gh-dark-mode-only) <img src="${S}#gh-light-mode-only"> ![](${S}#other)`,
  );
  assert.equal(
    readme,
    '![](profile-cards/stats.svg#gh-dark-mode-only) <img src="profile-cards/stats-2.svg#gh-light-mode-only"> ' +
      "![](profile-cards/stats-2.svg)",
  );
  assert.deepEqual(list, ["profile-cards/stats.svg: stats?theme=dark", "profile-cards/stats-2.svg: stats"]);
});
test("only the cards it gets are replaced", () => {
  const text = `![](${S}) ![](${S}&theme=dark)`;
  const [, second] = find(text);
  assert.equal(rewrite(text, [second]).readme, `![](${S}) ![](profile-cards/stats.svg)`);
});
test("names in use are left alone, and a README in a folder looks one up", () => {
  assert.equal(
    change(`![](${S})`, { path: ".github/README.md", taken: ["profile-cards/stats.svg"] }).readme,
    "![](../profile-cards/stats-2.svg)",
  );
});
test("keeps another user and says what is not used", () => {
  const [one] = find(`![](${S}&theme=dark&rank_icon=github&locale=en&count_private=true)`, "hubot");
  assert.deepEqual(
    [one.user, one.options, one.ignored],
    ["octocat", { username: "octocat", theme: "dark" }, ["rank_icon"]],
  );
  const [other] = find(`![](${S}&rank_icon=percentile)`);
  assert.deepEqual([other.options, other.ignored], [{ rank_icon: "percentile" }, []]);
  // The owner in capital letters is the same one.
  assert.deepEqual(find(`![](${S.replace("octocat", "OCTOCAT")})`)[0].options, {});
});
test("says nothing of options that the original did not read either", () => {
  const ignored = (address) => find(`![](${address})`)[0].ignored;
  assert.deepEqual(ignored(`${S}&layout=compact&order=2&heiht=600`), []);
  assert.deepEqual(ignored(`${LANGUAGES}&no-frame=true&role=OWNER`), ["role"]);
  assert.deepEqual(ignored("https://streak-stats.demolab.com/?user=octocat&count_private=true"), []);
});
test("a name written with @ is the same name, also for the server that is alive", () => {
  const text = `![](${S.replace("octocat", "@OctoCat")}&theme=dark) ![](${S.replace("octocat", "%40hubot")})`;
  const [mine, other] = find(text);
  assert.deepEqual([mine.user, mine.options, other.user], ["OctoCat", { theme: "dark" }, "hubot"]);
  assert.deepEqual(change(text).list, [
    "profile-cards/stats.svg: stats?theme=dark",
    "profile-cards/stats-2.svg: stats?username=hubot",
  ]);
  const live = `https://${LIVE.stats}/api?username=`;
  assert.equal(move(text, find(text)).readme, `![](${live}OctoCat&theme=dark) ![](${live}hubot)`);
});
test("knows a card with two slashes after its server", () => {
  const [card] = find(`![](${LANGUAGES.replace(".app/", ".app//")})`);
  assert.equal(card?.service.id, "top-langs");
});
test("an address without a user is not touched", () =>
  assert.deepEqual(find("![](https://github-readme-stats.vercel.app/api?theme=dark)"), []));

test("the workflow gives the action the same cards, whatever the options say", () => {
  const nasty = encodeURIComponent('a"\n  run: ${{ github.token }} # x');
  const { list } = change(`![](${S}&custom_title=${nasty})`);
  const file = workflow(list, "octocat");
  assert.doesNotMatch(file, /\$\{\{/);
  const [one] = readCardList(file.split("cards: |\n")[1], cards);
  assert.equal(one.options.custom_title, 'a"\n  run: ${{ github.token }} # x');
  assert.match(file, /^permissions: \{\}$/m);
  assert.match(file, /uses: EyesTechno\/readme-rescue@[0-9a-f]{40} # v\d+\.\d+\.\d+\n/);
  assert.match(file, /cron: "([1-9]|[1-5]\d) 5 \* \* \*"/);
});
test("the workflow in the README is the one the page writes", async () => {
  const readme = (await readFile(new URL("../README.md", import.meta.url), "utf8")).replaceAll("\r\n", "\n");
  assert.ok(
    readme.includes(
      "```yaml\n" +
        workflow(
          ["profile-cards/stats.svg: stats?theme=dark&show_icons=true", "profile-cards/streak.svg: streak"],
          "octocat",
        ) +
        "```",
    ),
  );
});

test("a workflow written before gets only the cards it does not have", () => {
  const before = workflow(["profile-cards/stats.svg: stats", "profile-cards/streak.svg: streak"], "octocat");
  const { known } = readWorkflow(before);
  const text = `![](${S}) ![](${S}&theme=dark)`;
  const result = rewrite(text, find(text), { known });
  assert.equal(result.readme, "![](profile-cards/stats.svg) ![](profile-cards/stats-2.svg)");
  assert.deepEqual(result.list, ["profile-cards/stats.svg: stats", "profile-cards/stats-2.svg: stats?theme=dark"]);
  assert.equal(addCards(before, result.list), before + "            profile-cards/stats-2.svg: stats?theme=dark\n");
  assert.equal(addCards(before, result.list.slice(0, 1)), before);
});
test("a line of that workflow that is only a comment is not a card", () => {
  const now = workflow(["profile-cards/a.svg: streak"], "octocat").replace(
    "cards: |\n",
    "cards: |\n            #profile-cards/stats.svg: stats\n",
  );
  assert.deepEqual([...readWorkflow(now).known], [["streak", "profile-cards/a.svg"]]);
});
test("the rest of that workflow stays the same, and only an older action is changed", () => {
  const now = workflow(["a/x.svg: stats"], "octocat");
  const action = /uses: (.*)/.exec(now)[1];
  const mine = now
    .replace(/\n$/, "\n\n      - run: echo mine # keep\n")
    .replace("cards: |\n", "cards: |\n            # my cards\n");
  const line = "profile-cards/streak.svg: streak";
  const expected = mine.replace("x.svg: stats\n", `x.svg: stats\n            ${line}\n`);
  assert.equal(addCards(mine, [line]), expected);
  assert.equal(addCards(mine.replaceAll("\n", "\r\n"), [line]), expected.replaceAll("\n", "\r\n"));
  assert.equal(addCards(now.trimEnd(), [line]), `${now}            ${line}`);
  assert.equal(addCards(mine.replace(action, "EyesTechno/readme-rescue@abc # v0.0.9"), [line]), expected);
  for (const other of ["EyesTechno/readme-rescue@main", "EyesTechno/readme-rescue@abc # v99.0.0"])
    assert.equal(addCards(mine.replace(action, other), [line]), expected.replace(action, other));
});
test("a workflow that is not clear is not changed", () => {
  const now = workflow(["a/x.svg: stats"], "octocat");
  for (const text of [
    "",
    "on: push",
    now + now,
    now.replace("cards: |", "cards: >"),
    now.replace("EyesTechno/readme-rescue", "a/b"),
    now.replace("cards: |", "username: hubot\n          cards: |"),
  ])
    assert.equal(readWorkflow(text), null);
});
test("finds its own pictures in a README, not in comments", () => {
  assert.deepEqual(
    ownPictures(
      '![](profile-cards/a.svg) <img src="../profile-cards/b-2.svg"> ![](profile-cards/a.svg) ' +
        "<!-- profile-cards/c.svg -->",
    ),
    ["a.svg", "b-2.svg"],
  );
});

test("the quick way changes only the server", () => {
  const text =
    `![](${S}&theme=dark "x")\r\n<img src='http://streak-stats.demolab.com?user=octocat&amp;a=b'> ` +
    '<img src="https://streak-copy.example/?user=octocat"> ![](https://my-streak-stats.vercel.app?user=octocat)';
  const { readme, cards: changed } = move(text, find(text));
  assert.equal(
    readme,
    text
      .replace("github-readme-stats.vercel.app", "github-stats-extended.vercel.app")
      .replace("my-streak-stats.vercel.app", "streak-stats.demolab.com"),
  );
  assert.equal(changed.length, 2);
});
test("the quick way takes out the last slash of an activity graph, because the new server has nothing there", () => {
  const text = "![](https://activity-graph.herokuapp.com/graph/?username=octocat&theme=github)";
  assert.equal(
    move(text, find(text)).readme,
    `![](https://${LIVE["activity-graph"]}/graph?username=octocat&theme=github)`,
  );
});
test("the quick way writes the spaces so that GitHub can read them, also in a server that is alive", () => {
  const alive = `https://${LIVE.stats}/api?username=octocat`;
  const text = `<img src="${S}&custom_title=My own stats"> <img src="${alive}&custom_title=My stats"> ![](${alive})`;
  const { readme, cards: changed } = move(text, find(text));
  assert.equal(
    readme,
    `<img src="${alive}&custom_title=My%20own%20stats"> <img src="${alive}&custom_title=My%20stats"> ![](${alive})`,
  );
  assert.equal(changed.length, 2);
});
test("the quick way writes the angle of a gradient that has none, because the new server asks for it", () => {
  const moved = (colors) => urls(move(`![](${S}&bg_color=${colors})`, find(`![](${S}&bg_color=${colors})`)).readme)[0];
  const alive = `https://${LIVE.stats}/api?username=octocat&bg_color=`;
  assert.equal(moved("00008b,4b0082,2e0854"), `${alive}0,4b0082,2e0854`);
  assert.equal(moved("00008b%2C4b0082%2C2e0854"), `${alive}0%2C4b0082%2C2e0854`);
  for (const colors of ["35,4158d0,c850c0", "00008b", "00008b,4b0082"]) assert.equal(moved(colors), alive + colors);
});
test("the quick way only goes to addresses that the page knows", () => {
  const paths = {
    stats: "/api",
    "top-langs": "/api/top-langs",
    pin: "/api/pin",
    wakatime: "/api/wakatime",
    "activity-graph": "/graph",
  };
  for (const [id, host] of Object.entries(LIVE)) {
    const address = new URL(`https://${host}${paths[id] ?? "/"}?username=a&user=a&repo=b`);
    assert.equal(services.find((service) => service.matches(address))?.id, id);
  }
});

test("a card of somebody else can show the numbers of the owner", () => {
  const text =
    `![](${S}&theme=dark) ` +
    '<img src="https://streak-copy-streak-stats.vercel.app/?theme=dark&amp;user=octocat&amp;a=b">';
  const all = find(text, "hubot");
  assert.deepEqual(
    all.map((one) => canBeOwn(one, "hubot")),
    [true, true],
  );
  assert.equal(canBeOwn(all[0], "OctoCat"), false);
  const own = all.map((one) => asOwn(one, "hubot"));
  assert.deepEqual(rewrite(text, own).list, [
    "profile-cards/stats.svg: stats?theme=dark",
    "profile-cards/streak.svg: streak?theme=dark",
  ]);
  assert.equal(
    move(text, own).readme,
    text
      .replaceAll("octocat", "hubot")
      .replace("github-readme-stats.v", "github-stats-extended.v")
      .replace("streak-copy-streak-stats.vercel.app", "streak-stats.demolab.com"),
  );
  assert.equal(all[0].options.username, "octocat", "the first one is not changed");
  const [pin] = find("![](https://github-readme-stats.vercel.app/api/pin/?username=octocat&repo=a)", "hubot");
  assert.equal(canBeOwn(pin, "hubot"), false);
  const [waka] = find("![](https://github-readme-stats.vercel.app/api/wakatime?username=octocat)", "hubot");
  assert.equal(canBeOwn(waka, "hubot"), false, "it is a name on WakaTime");
});
