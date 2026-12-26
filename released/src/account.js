// Reads the public numbers of an account, in the shape that the cards take.
import { DAY } from "./days.js";
import { wakatime } from "./wakatime.js";

const USER = `query($login: String!) { user(login: $login) {
  login name createdAt
  followers { totalCount } organizations { totalCount }
  pullRequests { totalCount } merged: pullRequests(states: MERGED) { totalCount } issues { totalCount }
  repositoriesContributedTo(contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) { totalCount }
  repositoryDiscussions { totalCount } repositoryDiscussionComments(onlyAnswers: true) { totalCount }
  contributionsCollection {
    contributionYears totalCommitContributions restrictedContributionsCount totalPullRequestReviewContributions
    contributionCalendar { weeks { contributionDays { date contributionCount } } } }
} }`;
// stargazerCount, because the token cannot read the list of stargazers.
const REPOSITORIES = `query($login: String!, $after: String) { user(login: $login) {
  repositories(
    first: 100, after: $after, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: { field: STARGAZERS, direction: DESC }
  ) {
    pageInfo { hasNextPage endCursor }
    nodes {
      name isFork createdAt stargazerCount
      languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
    }
} } }`;
const REPOSITORY = `query($login: String!, $name: String!) { repository(owner: $login, name: $name) {
  name owner { login } descriptionHTML isPrivate isArchived isTemplate stargazerCount forkCount
  primaryLanguage { name color }
} }`;
const YEAR = `query($login: String!, $from: DateTime!, $to: DateTime!) { user(login: $login) {
  contributionsCollection(from: $from, to: $to) {
    totalCommitContributions
    contributionCalendar { weeks { contributionDays { date contributionCount } } }
  }
} }`;
const CONTRIBUTED = `query($login: String!, $from: DateTime, $to: DateTime) { user(login: $login) {
  contributionsCollection(from: $from, to: $to) {
    startedAt endedAt totalRepositoriesWithContributedCommits
    commitContributionsByRepository(maxRepositories: 100) {
      contributions { totalCount }
      repository { name owner { login } isPrivate stargazerCount }
    }
  }
} }`;

const wholeYear = (year) => ({ from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` });

const toDays = ({ contributionCalendar }) =>
  contributionCalendar.weeks
    .flatMap((week) => week.contributionDays)
    .map(({ date, contributionCount }) => ({ date, count: contributionCount }));

// Returns a handler that gives a clearer error for something that does not exist.
const ifMissing = (message) => (error) => {
  throw error.type === "NOT_FOUND" ? new Error(message) : error;
};

const NAMED = { lt: "<", gt: ">", quot: '"', amp: "&" };
const LAST_CHARACTER = 0x10ffff;

function readEntity(all, decimal, hexadecimal, name) {
  if (name) return NAMED[name.toLowerCase()];
  const code = decimal ? Number(decimal) : parseInt(hexadecimal, 16);
  return String.fromCodePoint(Math.min(LAST_CHARACTER, code));
}

// GitHub writes the emoji of a description for us, but as HTML. Its own ones, like :octocat:, are images and go.
const toText = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:#(\d+)|#x([\da-f]+)|(lt|gt|quot|amp));/gi, readEntity)
    .trim();

async function readUser(graphql, login) {
  const missing = `There is no GitHub user called "${login}". Organizations have no cards.`;
  const { user } = await graphql(USER, { login }).catch(ifMissing(missing));
  const activity = user.contributionsCollection;
  return {
    login: user.login,
    name: user.name,
    createdAt: user.createdAt,
    followers: user.followers.totalCount,
    organizations: user.organizations.totalCount,
    pullRequests: user.pullRequests.totalCount,
    merged: user.merged.totalCount,
    issues: user.issues.totalCount,
    contributedTo: user.repositoriesContributedTo.totalCount,
    discussions: user.repositoryDiscussions.totalCount,
    answers: user.repositoryDiscussionComments.totalCount,
    commits: activity.totalCommitContributions,
    private: activity.restrictedContributionsCount,
    reviews: activity.totalPullRequestReviewContributions,
    years: activity.contributionYears,
    days: toDays(activity),
  };
}

async function readRepositories(graphql, login) {
  const all = [];
  let after = null;
  let hasMore = true;
  while (hasMore) {
    const { user } = await graphql(REPOSITORIES, { login, after });
    const { nodes, pageInfo } = user.repositories;
    all.push(...nodes);
    after = pageInfo.endCursor;
    hasMore = pageInfo.hasNextPage;
  }
  return all.map((one) => ({
    name: one.name,
    fork: one.isFork,
    createdAt: one.createdAt,
    stars: one.stargazerCount,
    languages: one.languages.edges.map(({ size, node }) => ({ ...node, size })),
  }));
}

async function readRepository(graphql, login, name) {
  if (!name) throw new Error('Say which repository, like "pin?repo=name".');
  const missing = `There is no public repository called "${login}/${name}".`;
  const { repository } = await graphql(REPOSITORY, { login, name }).catch(ifMissing(missing));
  // The token can read a private repository if the workflow is in it, and the picture may be public.
  if (repository.isPrivate) throw new Error(`"${login}/${name}" is private, so it has no card.`);
  return {
    name: repository.name,
    owner: repository.owner.login,
    description: toText(repository.descriptionHTML),
    archived: repository.isArchived,
    template: repository.isTemplate,
    stars: repository.stargazerCount,
    forks: repository.forkCount,
    language: repository.primaryLanguage,
  };
}

async function readYears(graphql, login, years) {
  const all = [];
  for (const year of [...years].sort()) {
    const { user } = await graphql(YEAR, { login, ...wholeYear(year) });
    const activity = user.contributionsCollection;
    all.push({ year, commits: activity.totalCommitContributions, days: toDays(activity) });
  }
  return all;
}

// The middle of a time, at the start of a day.
const middleOf = (from, to) => Math.floor((Date.parse(from) + Date.parse(to)) / 2 / DAY) * DAY;
const toDate = (time) => new Date(time).toISOString();

// The public repositories with commits of the user in each time, with all their commits.
async function readContributed(graphql, login, times) {
  const found = new Map();

  function add({ contributions, repository }) {
    if (repository.isPrivate) return;
    const { name, owner, stargazerCount } = repository;
    const key = `${owner.login}/${name}`;
    const one = found.get(key) ?? { name, owner: owner.login, stars: stargazerCount, commits: 0 };
    one.commits += contributions.totalCount;
    found.set(key, one);
  }

  // GitHub gives 100 repositories at most. If there are more, each half of the time is asked for on its own.
  async function look({ from, to }, halves = 2) {
    const { user } = await graphql(CONTRIBUTED, { login, from, to });
    const activity = user.contributionsCollection;
    const list = activity.commitContributionsByRepository;
    if (activity.totalRepositoriesWithContributedCommits > list.length && halves) {
      const { startedAt, endedAt } = activity;
      const middle = middleOf(startedAt, endedAt);
      await look({ from: startedAt, to: toDate(middle - 1000) }, halves - 1);
      await look({ from: toDate(middle), to: endedAt }, halves - 1);
      return;
    }
    list.forEach(add);
  }

  for (const time of times) await look(time);
  return [...found.values()];
}

// Without dates, GitHub gives the last year.
const LAST_YEAR = {};

// Everything the cards can ask for. Each part is read once, and only if a card needs it.
// A part can have a detail, like "repository:name".
export function account(graphql, login, web) {
  const yearsOf = async () => (await read("user")).years;
  const parts = {
    user: () => readUser(graphql, login),
    repositories: () => readRepositories(graphql, login),
    repository: (name) => readRepository(graphql, login, name),
    wakatime: () => wakatime(login, web),
    contributed: async (when) => {
      const times = when === "all" ? (await yearsOf()).map(wholeYear) : [LAST_YEAR];
      return readContributed(graphql, login, times);
    },
    years: async () => readYears(graphql, login, await yearsOf()),
  };
  const answers = {};
  const read = (need) => {
    const [name, detail] = need.split(/:(.*)/s);
    return (answers[need] ??= parts[name](detail));
  };

  // The account goes first, so a user that does not exist gets a clear error. A repository can also be of an
  // organization,
  // and WakaTime has its own users, so they go alone.
  const isAlone = (need) => need.startsWith("repository:") || need === "wakatime";
  return async (needs) => {
    const all = needs.length && needs.every(isAlone) ? {} : { user: await read("user") };
    for (const need of needs) all[need.split(":")[0]] = await read(need);
    return all;
  };
}
