// A GitHub for the tests of the action, with one repository. "files" is what it holds, and "commits" what was saved.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { data } from "./helpers.js";

const LONG = 200 * 24 * 60 * 60 * 1000;
const NOT_FOUND = { type: "NOT_FOUND", message: "Could not resolve" };
const MOVED = { type: "STALE_DATA", message: "Expected branch to point to another commit" };

export const answer = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const blobId = (text) =>
  createHash("sha1")
    .update(`blob ${Buffer.byteLength(text)}\0${text}`)
    .digest("hex");
const count = (totalCount) => ({ totalCount });

const calendar = () => ({
  weeks: [{ contributionDays: data().user.days.map((day) => ({ date: day.date, contributionCount: day.count })) }],
});

const user = (login) => ({
  login,
  name: null,
  createdAt: "2020-01-01T00:00:00Z",
  followers: count(1),
  organizations: count(0),
  pullRequests: count(2),
  merged: count(1),
  issues: count(3),
  repositoriesContributedTo: count(1),
  repositoryDiscussions: count(0),
  repositoryDiscussionComments: count(0),
  contributionsCollection: {
    contributionYears: [2026, 2025],
    totalCommitContributions: 7,
    restrictedContributionsCount: 0,
    totalPullRequestReviewContributions: 1,
    contributionCalendar: calendar(),
  },
});

// Two pages with a repository each.
const repositories = ({ after }) => ({
  pageInfo: { hasNextPage: !after, endCursor: "next" },
  nodes: [
    {
      name: "a",
      isFork: false,
      createdAt: "2020-01-01T00:00:00Z",
      stargazerCount: 5,
      languages: { edges: [{ size: 10, node: { name: "C", color: null } }] },
    },
  ],
});

const DESCRIPTION =
  '<div><g-emoji class="g-emoji">⚡</g-emoji> Fish &amp; chips &lt;3 &#39;' +
  '<img class="emoji" alt=":octocat:" src="https://a.b"></div>';
const repository = ({ login, name }) => ({
  name,
  owner: { login },
  descriptionHTML: DESCRIPTION,
  isPrivate: name === "secret",
  isArchived: false,
  isTemplate: false,
  stargazerCount: 1234,
  forkCount: 5,
  primaryLanguage: null,
});

const findRepository = (variables) =>
  variables.name === "gone"
    ? { data: { repository: null }, errors: [NOT_FOUND] }
    : { data: { repository: repository(variables) } };

const contribution = (name, commits, isPrivate = false) => ({
  contributions: count(commits),
  repository: { name, owner: { login: "acme" }, isPrivate, stargazerCount: 9 },
});

// With "isBusy", a long time has more repositories than the 100 that GitHub gives.
function contributed({ from = "2025-12-26T00:00:00Z", to = "2026-12-26T00:00:00Z" }, isBusy) {
  const isTooMuch = isBusy && Date.parse(to) - Date.parse(from) > LONG;
  const many = Array.from({ length: 100 }, (_, i) => contribution(`r${i}`, 1));
  return {
    startedAt: from,
    endedAt: to,
    totalRepositoriesWithContributedCommits: isTooMuch ? 150 : 2,
    commitContributionsByRepository: isTooMuch ? many : [contribution("tool", 3), contribution("secret", 50, true)],
  };
}

// The last commit, and the files that are asked for as "p0", "p1"... with the branch before their path.
function head(variables, files) {
  const asked = Object.entries(variables).filter(([key]) => /^p\d/.test(key));
  const blobs = asked.map(([key, value]) => {
    const text = files[value.split(":")[1]];
    return ["f" + key.slice(1), text === undefined ? null : { oid: blobId(text), text }];
  });
  return { ref: { target: { oid: "abc" } }, ...Object.fromEntries(blobs) };
}

// - "stale" is how many commits fail because the branch moved, with the error in "moved"
// - "refuse" is the error of every commit
export function github({ files = {}, users = ["octocat"], stale = 0, moved = MOVED, refuse, busy } = {}) {
  const commits = [];
  const asked = [];
  let staleLeft = stale;

  function commit({ input }) {
    if (refuse) return { errors: [refuse] };
    if (staleLeft > 0) {
      staleLeft--;
      return { errors: [moved] };
    }
    for (const { path, contents } of input.fileChanges.additions) {
      files[path] = Buffer.from(contents, "base64").toString();
    }
    commits.push(input);
    return { data: { createCommitOnBranch: { commit: { url: "https://github.com/c/1" } } } };
  }

  function read(query, variables) {
    if (query.startsWith("mutation")) return commit(variables);
    if (query.includes("ref(qualifiedName")) return { data: { repository: head(variables, files) } };
    if (query.includes("commitContributionsByRepository")) {
      return { data: { user: { contributionsCollection: contributed(variables, busy) } } };
    }
    if (query.includes("repository(owner: $login")) return findRepository(variables);
    if (!users.includes(variables.login)) return { data: { user: null }, errors: [NOT_FOUND] };
    if (query.includes("repositories(")) return { data: { user: { repositories: repositories(variables) } } };
    return { data: { user: user(variables.login) } };
  }

  async function fetch(url, { body, headers }) {
    const { query, variables } = JSON.parse(body);
    asked.push(query);
    assert.equal(url, "https://api.github.com/graphql");
    assert.equal(headers.Authorization, "Bearer secret");
    return answer(read(query, variables));
  }
  return { fetch, commits, files, asked };
}
