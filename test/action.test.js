import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { run } from "../src/action.js";
import { client } from "../src/github.js";
import { wakatime } from "../src/wakatime.js";
import { MARK } from "../src/svg.js";
import { NOW, data, texts } from "./helpers.js";

const answer = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const id = (text) => createHash("sha1").update(`blob ${Buffer.byteLength(text)}\0${text}`).digest("hex");

// A GitHub with one repository. "files" is what it holds.
function github({ files = {}, users = ["octocat"], stale = 0, moved = { type: "STALE_DATA", message: "Expected branch to point to another commit" }, refuse, busy } = {}) {
  const commits = [], asked = [];
  const calendar = { weeks: [{ contributionDays: data().user.days.map(({ date, count }) => ({ date, contributionCount: count })) }] }, n = (totalCount) => ({ totalCount });
  const fetch = async (url, { body, headers }) => {
    const { query, variables } = JSON.parse(body);
    asked.push(query);
    assert.equal(url, "https://api.github.com/graphql");
    assert.equal(headers.Authorization, "Bearer secret");
    if (query.startsWith("mutation")) {
      if (refuse) return answer({ errors: [refuse] });
      if (stale-- > 0) return answer({ errors: [moved] });
      for (const { path, contents } of variables.input.fileChanges.additions) files[path] = Buffer.from(contents, "base64").toString();
      commits.push(variables.input);
      return answer({ data: { createCommitOnBranch: { commit: { url: "https://github.com/c/1" } } } });
    }
    if (query.includes("ref(qualifiedName")) return answer({ data: { repository: { ref: { target: { oid: "abc" } }, ...Object.fromEntries(Object.entries(variables).filter(([key]) => /^p\d/.test(key)).map(([key, value]) => { const text = files[value.split(":")[1]]; return ["f" + key.slice(1), text === undefined ? null : { oid: id(text), text }]; })) } } });
    if (query.includes("commitContributionsByRepository")) {
      const from = variables.from ?? "2025-12-26T00:00:00Z", to = variables.to ?? "2026-12-26T00:00:00Z", long = Date.parse(to) - Date.parse(from) > 200 * 86400000;
      const one = (name, totalCount, isPrivate = false) => ({ contributions: { totalCount }, repository: { name, owner: { login: "acme" }, isPrivate, stargazerCount: 9 } });
      const list = busy && long ? Array.from({ length: 100 }, (_, i) => one(`r${i}`, 1)) : [one("tool", 3), one("secret", 50, true)];
      return answer({ data: { user: { contributionsCollection: { startedAt: from, endedAt: to, totalRepositoriesWithContributedCommits: busy && long ? 150 : 2, commitContributionsByRepository: list } } } });
    }
    if (query.includes("repository(owner: $login")) {
      if (variables.name === "gone") return answer({ data: { repository: null }, errors: [{ type: "NOT_FOUND", message: "Could not resolve" }] });
      return answer({ data: { repository: { name: variables.name, owner: { login: variables.login }, descriptionHTML: '<div><g-emoji class="g-emoji">⚡</g-emoji> Fish &amp; chips &lt;3 &#39;<img class="emoji" alt=":octocat:" src="https://a.b"></div>', isPrivate: variables.name === "secret", isArchived: false, isTemplate: false, stargazerCount: 1234, forkCount: 5, primaryLanguage: null } } });
    }
    if (!users.includes(variables.login)) return answer({ data: { user: null }, errors: [{ type: "NOT_FOUND", message: "Could not resolve" }] });
    if (query.includes("repositories(")) return answer({ data: { user: { repositories: { pageInfo: { hasNextPage: !variables.after, endCursor: "next" }, nodes: [{ name: "a", isFork: false, createdAt: "2020-01-01T00:00:00Z", stargazerCount: 5, languages: { edges: [{ size: 10, node: { name: "C", color: null } }] } }] } } } });
    const collection = { contributionYears: [2026, 2025], totalCommitContributions: 7, restrictedContributionsCount: 0, totalPullRequestReviewContributions: 1, contributionCalendar: calendar };
    return answer({ data: { user: { login: variables.login, name: null, createdAt: "2020-01-01T00:00:00Z", followers: n(1), organizations: n(0), pullRequests: n(2), merged: n(1), issues: n(3), repositoriesContributedTo: n(1), repositoryDiscussions: n(0), repositoryDiscussionComments: n(0), contributionsCollection: collection } } });
  };
  return { fetch, commits, files, asked };
}
const env = (cards, more) => ({ INPUT_TOKEN: "secret", INPUT_CARDS: cards, GITHUB_REPOSITORY: "octocat/octocat", GITHUB_REF_NAME: "main", GITHUB_REF_TYPE: "branch", GITHUB_EVENT_NAME: "schedule", ...more });
async function go(hub, cards, more) {
  const lines = [];
  const code = await run(env(cards, more), { fetch: hub.fetch, wait: async () => {}, now: NOW, log: (line) => lines.push(line) });
  return { code, log: lines.join("\n") };
}

test("draws every card in one commit, and does not commit again if nothing changed", async () => {
  const hub = github(), cards = "c/stats.svg: stats\nc/langs.svg: top-langs\nc/streak.svg: streak\nc/t.svg: trophies\nc/graph.svg: activity-graph";
  assert.equal((await go(hub, cards)).code, 0);
  assert.equal(hub.commits.length, 1);
  assert.deepEqual(Object.keys(hub.files), ["c/stats.svg", "c/langs.svg", "c/streak.svg", "c/t.svg", "c/graph.svg"]);
  assert.match(hub.commits[0].message.headline, /\[skip ci\]$/);
  assert.equal(hub.commits[0].expectedHeadOid, "abc");
  assert.match(hub.files["c/stats.svg"], />10<\/text>/, "the stars of both pages");
  assert.equal(hub.asked.filter((query) => query.includes("repositories(first")).length, 2, "each part is read once");
  assert.match((await go(hub, cards)).log, /did not change/);
  assert.equal(hub.commits.length, 1);
});
test("saves only the card that changed", async () => {
  const hub = github();
  await go(hub, "a.svg: stats\nb.svg: streak");
  hub.files["b.svg"] = `<!-- ${MARK} -->old`;
  await go(hub, "a.svg: stats\nb.svg: streak");
  assert.deepEqual(hub.commits[1].fileChanges.additions.map((one) => one.path), ["b.svg"]);
});
test("does not write over a file that is not its own", async () => {
  const hub = github({ files: { "logo.svg": "<svg/>" } });
  await assert.rejects(go(hub, "logo.svg: stats"), /not a card of readme-rescue/);
  assert.equal(hub.files["logo.svg"], "<svg/>");
});
test("a card that fails does not stop the others, and the run says it", async () => {
  const hub = github(), { code, log } = await go(hub, "a.svg: stats\nb.svg: stats?username=nobody");
  assert.equal(code, 1);
  assert.match(log, /^::error::b\.svg: There is no GitHub user called "nobody"/m);
  assert.deepEqual(Object.keys(hub.files), ["a.svg"]);
});
test("draws repositories, also those of an organization, and reads each one once", async () => {
  const hub = github(), { code } = await go(hub, "a.svg: pin?username=acme&repo=one\nb.svg: pin?username=acme&repo=one&theme=dark\nc.svg: pin?username=acme&repo=two");
  assert.equal(code, 0);
  assert.equal(hub.asked.filter((query) => query.includes("descriptionHTML")).length, 2);
  assert.ok(texts(hub.files["a.svg"]).includes("⚡ Fish & chips <3 '"));
  assert.ok(texts(hub.files["a.svg"]).includes("1.2k"));
});
test("a repository that is missing, private or not said has no card", async () => {
  const { code, log } = await go(github(), "a.svg: pin?repo=gone\nb.svg: pin?repo=secret\nc.svg: pin");
  assert.equal(code, 1);
  for (const text of [/a\.svg: There is no public repository called "octocat\/gone"/, /b\.svg: "octocat\/secret" is private/, /c\.svg: Say which repository/]) assert.match(log, text);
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
  const hub = github(), seen = [], fetch = async (url, init) => {
    if (!url.startsWith("https://wakatime.com/")) return hub.fetch(url, init);
    seen.push([url, init.headers.Authorization]);
    return answer({ data: { range: "last_7_days", human_readable_range: "last week", is_language_usage_visible: true, is_up_to_date: true, languages: [{ name: "Go", total_seconds: 3700 }] } });
  };
  const { code } = await go({ fetch }, "a.svg: wakatime?username=some+one\nb.svg: wakatime?username=some+one&layout=compact");
  assert.equal(code, 0);
  assert.deepEqual(seen, [["https://wakatime.com/api/v1/users/some%20one/stats", undefined]]);
  assert.deepEqual(texts(hub.files["a.svg"]), ["WakaTime, last 7 days", "Go", "1 h 1 min"]);
});
test("waits while WakaTime is counting, and says what went wrong", async () => {
  const counting = { data: { is_language_usage_visible: true, is_up_to_date: false, percent_calculated: 0, languages: [] } };
  const read = async (...answers) => { let times = 0; const result = await wakatime("x", { wait, fetch: async () => answer(...answers[Math.min(times++, answers.length - 1)]) }).catch((error) => error.message); return [result, times]; };
  assert.deepEqual(await read([counting, 202]), ["WakaTime is still counting. The next run will try again.", 3]);
  assert.deepEqual(await read([{}, 404]), ['There is no public WakaTime profile called "x".', 1]);
  assert.deepEqual(await read([{}, 500]), ["WakaTime answered: error 500", 3]);
  const [result, times] = await read([counting, 202], [{ data: { ...counting.data, languages: [{ name: "Go", total_seconds: 60 }] } }, 202]);
  assert.deepEqual([result.languages, times], [[{ name: "Go", seconds: 60 }], 2]);
});
test("retries when someone pushed in the meantime", async () => {
  // The two answers that GitHub gives.
  const one = "0123456789".repeat(4), another = "abcdef0123".repeat(4);
  for (const moved of [{ type: "STALE_DATA", message: `Expected branch to point to "${one}" but it did not.  Pull and try again.` }, { type: "FORBIDDEN", message: `is at ${another} but expected ${one}` }]) {
    const hub = github({ stale: 4, moved });
    assert.equal((await go(hub, "a.svg: stats")).code, 0);
    assert.equal(hub.commits.length, 1);
    await assert.rejects(go(github({ stale: 99, moved }), "a.svg: stats"), /could not be saved/);
  }
});
test("says how to fix a missing permission", async () => {
  await assert.rejects(go(github({ refuse: { type: "FORBIDDEN", message: "Resource not accessible by integration" } }), "a.svg: stats"), /contents: write/);
  await assert.rejects(go(github({ refuse: { type: "FORBIDDEN", message: "Something else" } }), "a.svg: stats"), /could not be saved.*Something else/);
});
test("does not run in pull requests, from a tag or without a token", async () => {
  const hub = github();
  await assert.rejects(go(hub, "a.svg: stats", { GITHUB_EVENT_NAME: "pull_request_target" }), /pull requests/);
  await assert.rejects(go(hub, "a.svg: stats", { GITHUB_REF_TYPE: "tag" }), /branch/);
  await assert.rejects(go(hub, "a.svg: stats", { INPUT_TOKEN: "" }), /token/);
  assert.equal(hub.asked.length, 0);
});

const wait = async () => {};
test("tries three times when GitHub fails, and no more", async () => {
  let times = 0;
  const flaky = client("t", { wait, fetch: async () => (++times < 3 ? answer({}, 502) : answer({ data: 1 })) });
  assert.equal(await flaky("q"), 1);
  times = -9;
  await assert.rejects(flaky("q"), /error 502/);
  assert.equal(times, -6);
  await assert.rejects(client("t", { wait, fetch: async () => { throw new Error("offline"); } })("q"), /could not be reached: offline/);
});
test("does not insist when it makes no sense", async () => {
  for (const [body, status, headers, text] of [[{}, 401, {}, /accept the token/], [{ errors: [{ type: "RATE_LIMITED", message: "x" }] }, 200, {}, /request limit/], [{ message: "secondary rate limit" }, 403, { "retry-after": "3600" }, /request limit/], [{ message: "Bad" }, 400, {}, /Bad/]]) {
    let times = 0;
    await assert.rejects(client("t", { wait, fetch: async () => { times++; return answer(body, status, headers); } })("q"), text);
    assert.equal(times, 1);
  }
});
