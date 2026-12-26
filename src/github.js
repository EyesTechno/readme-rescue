// Reads the public numbers of an account with the token that GitHub Actions gives to every workflow.
const API = "https://api.github.com/graphql";
const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

export function client(token, { fetch: ask = fetch, wait = sleep } = {}) {
  return async function graphql(query, variables = {}) {
    for (let attempt = 1; ; attempt++) {
      let problem, pause = attempt * 5;
      try {
        const response = await ask(API, { method: "POST", headers: { Authorization: `Bearer ${token}`, "User-Agent": "readme-rescue", "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30000) });
        const body = await response.json().catch(() => ({}));
        if (response.status === 401) throw Object.assign(new Error("GitHub did not accept the token."), { final: true });
        const [error] = body.errors || [];
        if (response.ok && !error) return body.data;
        const limited = error?.type === "RATE_LIMITED" || response.status === 429 || (response.status === 403 && /rate limit/i.test(body.message));
        problem = limited ? "GitHub's request limit was reached. The next run will try again." : `GitHub answered: ${error?.message || body.message || `error ${response.status}`}`;
        if (Number(response.headers.get("retry-after")) > 0) pause = Number(response.headers.get("retry-after"));
        const lasting = error ? /^(NOT_FOUND|FORBIDDEN|INSUFFICIENT_SCOPES|STALE_DATA|UNPROCESSABLE|RATE_LIMITED)$/.test(error.type) : response.status < 500 && !limited;
        if (lasting || pause > 60) throw Object.assign(new Error(problem), { final: true, type: error?.type });
      } catch (error) {
        if (error.final) throw error;
        problem ??= `GitHub could not be reached: ${error.message}`;
      }
      if (attempt === 3) throw new Error(problem);
      await wait(pause);
    }
  };
}

const USER = `query($login: String!) { user(login: $login) {
  login name createdAt
  followers { totalCount } organizations { totalCount }
  pullRequests { totalCount } merged: pullRequests(states: MERGED) { totalCount } issues { totalCount }
  repositoriesContributedTo(contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) { totalCount }
  repositoryDiscussions { totalCount } repositoryDiscussionComments(onlyAnswers: true) { totalCount }
  contributionsCollection { contributionYears totalCommitContributions restrictedContributionsCount totalPullRequestReviewContributions
    contributionCalendar { weeks { contributionDays { date contributionCount } } } }
} }`;
// stargazerCount, because the token cannot read the list of stargazers.
const REPOSITORIES = `query($login: String!, $after: String) { user(login: $login) {
  repositories(first: 100, after: $after, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: { field: STARGAZERS, direction: DESC }) {
    pageInfo { hasNextPage endCursor }
    nodes { name isFork createdAt stargazerCount languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } } }
} } }`;
const YEAR = `query($login: String!, $from: DateTime!, $to: DateTime!) { user(login: $login) { contributionsCollection(from: $from, to: $to) {
  totalCommitContributions contributionCalendar { weeks { contributionDays { date contributionCount } } }
} } }`;

const days = (collection) => collection.contributionCalendar.weeks.flatMap((week) => week.contributionDays).map((day) => ({ date: day.date, count: day.contributionCount }));

// Everything the cards can ask for. Each part is read once, and only if a card needs it.
export function account(graphql, login) {
  const parts = {
    async user() {
      const { user } = await graphql(USER, { login }).catch((error) => {
        throw error.type === "NOT_FOUND" ? new Error(`There is no GitHub user called "${login}". Organizations have no cards.`) : error;
      });
      const activity = user.contributionsCollection;
      return {
        login: user.login, name: user.name, createdAt: user.createdAt,
        followers: user.followers.totalCount, organizations: user.organizations.totalCount,
        pullRequests: user.pullRequests.totalCount, merged: user.merged.totalCount, issues: user.issues.totalCount,
        contributedTo: user.repositoriesContributedTo.totalCount,
        discussions: user.repositoryDiscussions.totalCount, answers: user.repositoryDiscussionComments.totalCount,
        commits: activity.totalCommitContributions, private: activity.restrictedContributionsCount, reviews: activity.totalPullRequestReviewContributions,
        years: activity.contributionYears, days: days(activity),
      };
    },
    async repositories() {
      const all = [];
      for (let after = null; ;) {
        const { nodes, pageInfo } = (await graphql(REPOSITORIES, { login, after })).user.repositories;
        all.push(...nodes.map((one) => ({ name: one.name, fork: one.isFork, createdAt: one.createdAt, stars: one.stargazerCount, languages: one.languages.edges.map(({ size, node }) => ({ ...node, size })) })));
        if (!pageInfo.hasNextPage) return all;
        after = pageInfo.endCursor;
      }
    },
    async years() {
      const all = [];
      for (const year of [...(await read("user")).years].sort()) {
        const { user } = await graphql(YEAR, { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` });
        all.push({ year, commits: user.contributionsCollection.totalCommitContributions, days: days(user.contributionsCollection) });
      }
      return all;
    },
  };
  const answers = {};
  const read = (name) => (answers[name] ??= parts[name]());
  // The account goes first, so a user that does not exist gets a clear error.
  return async (names) => {
    const all = { user: await read("user") };
    for (const name of names) all[name] = await read(name);
    return all;
  };
}
