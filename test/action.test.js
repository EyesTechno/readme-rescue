import assert from "node:assert/strict";
import { test } from "node:test";
import { run } from "../src/action.js";
import { client } from "../src/github.js";
import { MARK } from "../src/svg.js";
import { wakatime } from "../src/wakatime.js";
import { answer, github } from "./fake-graphql.js";
import { NOW, texts } from "./helpers.js";

const noWait = async () => {};
const env = (cards, more) => ({
  INPUT_TOKEN: "secret",
  INPUT_CARDS: cards,
  GITHUB_REPOSITORY: "octocat/octocat",
  GITHUB_REF_NAME: "main",
  GITHUB_REF_TYPE: "branch",
  GITHUB_EVENT_NAME: "schedule",
  ...more,
});
async function go(hub, cards, more) {
  const lines = [];
  const code = await run(env(cards, more), {
    fetch: hub.fetch,
    wait: noWait,
    now: NOW,
    log: (line) => lines.push(line),
  });
  return { code, log: lines.join("\n") };
}

test("draws every card in one commit, and does not commit again if nothing changed", async () => {
  const hub = github();
  const cards =
    "c/stats.svg: stats\nc/langs.svg: top-langs\nc/streak.svg: streak\nc/t.svg: trophies\nc/graph.svg: activity-graph";
  assert.equal((await go(hub, cards)).code, 0);
  assert.equal(hub.commits.length, 1);
  assert.deepEqual(Object.keys(hub.files), ["c/stats.svg", "c/langs.svg", "c/streak.svg", "c/t.svg", "c/graph.svg"]);
  assert.match(hub.commits[0].message.headline, /\[skip ci\]$/);
  assert.equal(hub.commits[0].expectedHeadOid, "abc");
  assert.match(hub.files["c/stats.svg"], />10<\/text>/, "the stars of both pages");
  assert.equal(hub.asked.filter((query) => query.includes("repositories(")).length, 2, "each part is read once");
  assert.match((await go(hub, cards)).log, /did not change/);
  assert.equal(hub.commits.length, 1);
});

test("saves only the card that changed", async () => {
  const hub = github();
  await go(hub, "a.svg: stats\nb.svg: streak");
  hub.files["b.svg"] = `<!-- ${MARK} -->old`;
  await go(hub, "a.svg: stats\nb.svg: streak");
  assert.deepEqual(
    hub.commits[1].fileChanges.additions.map((one) => one.path),
    ["b.svg"],
  );
});

test("does not write over a file that is not its own", async () => {
  const hub = github({ files: { "logo.svg": "<svg/>" } });
  await assert.rejects(go(hub, "logo.svg: stats"), /not a card of readme-rescue/);
  assert.equal(hub.files["logo.svg"], "<svg/>");
});

test("a card that fails does not stop the others, and the run says it", async () => {
  const hub = github();
  const { code, log } = await go(hub, "a.svg: stats\nb.svg: stats?username=nobody");
  assert.equal(code, 1);
  assert.match(log, /^::error::b\.svg: There is no GitHub user called "nobody"/m);
  assert.deepEqual(Object.keys(hub.files), ["a.svg"]);
});

test("draws the cards of a user called like something that every object has", async () => {
  const hub = github({ users: ["constructor"] });
  assert.equal((await go(hub, "a.svg: stats?username=constructor")).code, 0);
  assert.equal(texts(hub.files["a.svg"])[0], "constructor's GitHub stats");
});

test("draws repositories, also those of an organization, and reads each one once", async () => {
  const hub = github();
  const lines = [
    "a.svg: pin?username=acme&repo=one",
    "b.svg: pin?username=acme&repo=one&theme=dark",
    "c.svg: pin?username=acme&repo=two",
  ];
  const { code } = await go(hub, lines.join("\n"));
  assert.equal(code, 0);
  assert.equal(hub.asked.filter((query) => query.includes("descriptionHTML")).length, 2);
  assert.ok(texts(hub.files["a.svg"]).includes("⚡ Fish & chips <3 '"));
  assert.ok(texts(hub.files["a.svg"]).includes("1.2k"));
});

test("a repository that is missing, private or not said has no card", async () => {
  const { code, log } = await go(github(), "a.svg: pin?repo=gone\nb.svg: pin?repo=secret\nc.svg: pin");
  assert.equal(code, 1);
  for (const text of [
    /a\.svg: There is no public repository called "octocat\/gone"/,
    /b\.svg: "octocat\/secret" is private/,
    /c\.svg: Say which repository/,
  ])
    assert.match(log, text);
});

test("adds up the commits in each repository, without the private ones", async () => {
  const hub = github();
  await go(hub, "a.svg: contributed\nb.svg: contributed?combine_all_yearly_contributions=true");
  assert.deepEqual(texts(hub.files["a.svg"]).slice(1), ["acme/tool", "3 commits", "9"]);
  assert.ok(texts(hub.files["b.svg"]).includes("6 commits"), "3 in each year");
});

test("asks again by halves when a year has too many repositories", async () => {
  const hub = github({ busy: true });
  await go(hub, "a.svg: contributed");
  assert.equal(hub.asked.filter((query) => query.includes("commitContributionsByRepository")).length, 3);
  assert.ok(texts(hub.files["a.svg"]).includes("6 commits"), "3 in each half, and nothing of the first answer");
});

test("reads WakaTime without giving it the token, and only once", async () => {
  const hub = github();
  const seen = [];
  const fetch = async (url, init) => {
    if (!url.startsWith("https://wakatime.com/")) return hub.fetch(url, init);
    seen.push([url, init.headers.Authorization]);
    return answer({
      data: {
        range: "last_7_days",
        human_readable_range: "last week",
        is_language_usage_visible: true,
        is_up_to_date: true,
        languages: [{ name: "Go", total_seconds: 3700 }],
      },
    });
  };
  const { code } = await go(
    { fetch },
    "a.svg: wakatime?username=some+one\nb.svg: wakatime?username=some+one&layout=compact",
  );
  assert.equal(code, 0);
  assert.deepEqual(seen, [["https://wakatime.com/api/v1/users/some%20one/stats", undefined]]);
  assert.deepEqual(texts(hub.files["a.svg"]), ["WakaTime, last 7 days", "Go", "1 h 1 min"]);
});

test("waits while WakaTime is counting, and says what went wrong", async () => {
  const counting = {
    data: { is_language_usage_visible: true, is_up_to_date: false, percent_calculated: 0, languages: [] },
  };
  // The last answer is the one of all the calls after it.
  const read = async (...answers) => {
    let times = 0;
    const fetch = async () => {
      const [body, status] = answers[Math.min(times, answers.length - 1)];
      times++;
      return answer(body, status);
    };
    const result = await wakatime("x", { wait: noWait, fetch }).catch((error) => error.message);
    return [result, times];
  };
  assert.deepEqual(await read([counting, 202]), ["WakaTime is still counting. The next run will try again.", 3]);
  assert.deepEqual(await read([{}, 404]), ['There is no public WakaTime profile called "x".', 1]);
  assert.deepEqual(await read([{}, 500]), ["WakaTime answered: error 500", 3]);
  const [result, times] = await read(
    [counting, 202],
    [{ data: { ...counting.data, languages: [{ name: "Go", total_seconds: 60 }] } }, 202],
  );
  assert.deepEqual([result.languages, times], [[{ name: "Go", seconds: 60 }], 2]);
});

test("retries when someone pushed in the meantime", async () => {
  // The two answers that GitHub gives.
  const one = "0123456789".repeat(4);
  const another = "abcdef0123".repeat(4);
  for (const moved of [
    { type: "STALE_DATA", message: `Expected branch to point to "${one}" but it did not.  Pull and try again.` },
    { type: "FORBIDDEN", message: `is at ${another} but expected ${one}` },
  ]) {
    const hub = github({ stale: 4, moved });
    assert.equal((await go(hub, "a.svg: stats")).code, 0);
    assert.equal(hub.commits.length, 1);
    await assert.rejects(go(github({ stale: 99, moved }), "a.svg: stats"), /could not be saved/);
  }
});

test("says how to fix a missing permission", async () => {
  await assert.rejects(
    go(github({ refuse: { type: "FORBIDDEN", message: "Resource not accessible by integration" } }), "a.svg: stats"),
    /contents: write/,
  );
  await assert.rejects(
    go(github({ refuse: { type: "FORBIDDEN", message: "Something else" } }), "a.svg: stats"),
    /could not be saved.*Something else/,
  );
});

test("does not run in pull requests, from a tag or without a token", async () => {
  const hub = github();
  await assert.rejects(go(hub, "a.svg: stats", { GITHUB_EVENT_NAME: "pull_request_target" }), /pull requests/);
  await assert.rejects(go(hub, "a.svg: stats", { GITHUB_REF_TYPE: "tag" }), /branch/);
  await assert.rejects(go(hub, "a.svg: stats", { INPUT_TOKEN: "" }), /token/);
  assert.equal(hub.asked.length, 0);
});

test("tries three times when GitHub fails, and no more", async () => {
  // Gives an error as many times as "failures", and says how many times it was asked.
  const ask = async (failures) => {
    let times = 0;
    const fetch = async () => {
      times++;
      return times <= failures ? answer({}, 502) : answer({ data: 1 });
    };
    const result = await client("t", { wait: noWait, fetch })("q").catch((error) => error.message);
    return [result, times];
  };
  assert.deepEqual(await ask(2), [1, 3]);
  assert.deepEqual(await ask(9), ["GitHub answered: error 502", 3]);

  const offline = async () => {
    throw new Error("offline");
  };
  await assert.rejects(client("t", { wait: noWait, fetch: offline })("q"), /could not be reached: offline/);
});

test("does not insist when it makes no sense", async () => {
  for (const [body, status, headers, text] of [
    [{}, 401, {}, /accept the token/],
    [{ errors: [{ type: "RATE_LIMITED", message: "x" }] }, 200, {}, /request limit/],
    [{ message: "secondary rate limit" }, 403, { "retry-after": "3600" }, /request limit/],
    [{ message: "Bad" }, 400, {}, /Bad/],
  ]) {
    let times = 0;
    await assert.rejects(
      client("t", {
        wait: noWait,
        fetch: async () => {
          times++;
          return answer(body, status, headers);
        },
      })("q"),
      text,
    );
    assert.equal(times, 1);
  }
});
