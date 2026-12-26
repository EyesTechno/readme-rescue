// Finds out what the built-in token of GitHub Actions can read about public accounts.
import { appendFileSync } from "node:fs";

const token = process.env.GITHUB_TOKEN;
const headers = { Authorization: `Bearer ${token}`, "User-Agent": "readme-rescue", Accept: "application/vnd.github+json" };
const lines = [];
const say = (line) => { console.log(line); lines.push(line); };

async function graphql(query, variables) {
  const response = await fetch("https://api.github.com/graphql", { method: "POST", headers, body: JSON.stringify({ query, variables }) });
  const body = await response.json();
  return { status: response.status, data: body.data, errors: (body.errors || [body.message]).filter(Boolean).map((error) => `${error.type || ""} ${error.message || error}`), left: response.headers.get("x-ratelimit-remaining"), limit: response.headers.get("x-ratelimit-limit") };
}
const rest = async (path) => {
  const response = await fetch("https://api.github.com/" + path, { headers });
  return { status: response.status, data: await response.json(), left: response.headers.get("x-ratelimit-remaining"), limit: response.headers.get("x-ratelimit-limit") };
};

// One question per field, so a refusal says which field it is.
const FIELDS = {
  followers: "followers { totalCount }",
  pullRequests: "pullRequests { totalCount }",
  mergedPullRequests: "pullRequests(states: MERGED) { totalCount }",
  issues: "issues { totalCount }",
  contributedTo: "repositoriesContributedTo(contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) { totalCount }",
  commitsLastYear: "contributionsCollection { totalCommitContributions restrictedContributionsCount }",
  reviews: "contributionsCollection { totalPullRequestReviewContributions }",
  years: "contributionsCollection { contributionYears }",
  calendar: "contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }",
  starsByCount: "repositories(first: 100, ownerAffiliations: OWNER, orderBy: { field: STARGAZERS, direction: DESC }) { totalCount nodes { stargazerCount } }",
  starsByList: "repositories(first: 100, ownerAffiliations: OWNER, orderBy: { field: STARGAZERS, direction: DESC }) { nodes { stargazers { totalCount } } }",
  languages: "repositories(first: 100, ownerAffiliations: OWNER, isFork: false) { nodes { languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } } } }",
  organizations: "organizations { totalCount }",
  created: "createdAt",
};
const short = (value) => {
  const text = JSON.stringify(value);
  return text.length > 110 ? text.slice(0, 110) + "…" : text;
};

for (const login of process.env.LOGINS.split(/[\s,]+/).filter(Boolean)) {
  say(`\n## ${login}\n\n| Field | Status | Cost | Answer |\n| --- | --- | --- | --- |`);
  for (const [name, field] of Object.entries(FIELDS)) {
    const { status, data, errors } = await graphql(`query($login: String!) { rateLimit { cost } user(login: $login) { ${field} } }`, { login });
    say(`| ${name} | ${status} | ${data?.rateLimit?.cost ?? "-"} | ${errors.length ? "REFUSED " + short([...new Set(errors)]) : short(data.user)} |`);
  }
  for (const path of [`users/${login}`, `users/${login}/repos?per_page=100&type=owner`, `search/issues?q=author:${login}+type:pr&per_page=1`, `search/issues?q=author:${login}+type:issue&per_page=1`, `search/commits?q=author:${login}&per_page=1`]) {
    const { status, data, left, limit } = await rest(path);
    say(`| REST ${path.split("?")[0]} | ${status} | ${left}/${limit} left | ${Array.isArray(data) ? `${data.length} repositories, ${data.reduce((sum, repo) => sum + repo.stargazers_count, 0)} stars` : short(data.total_count ?? data.followers ?? data)} |`);
  }
}
const { data } = await rest("rate_limit");
say(`\nLimits: REST ${data.resources.core.used} of ${data.resources.core.limit} used, GraphQL ${data.resources.graphql.used} of ${data.resources.graphql.limit} used.`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
