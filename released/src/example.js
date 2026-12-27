// Made-up numbers, always the same, to show how a card looks before the action draws the real one.
import { move } from "./days.js";

const DAYS = 365;
// The days of the current streak.
const STREAK = 12;

// The same numbers each time, that look as if they were random.
function* randomNumbers(seed) {
  let current = seed;
  while (true) {
    current = (current * 16807) % 2147483647;
    yield current;
  }
}

function exampleDays(last) {
  const numbers = randomNumbers(7);
  const days = Array.from({ length: DAYS }, (_, i) => {
    const random = numbers.next().value;
    // Two of every five days are empty before the streak.
    const usual = random % 5 < 2 ? 0 : random % 13;
    return { date: move(last, -i), count: i < STREAK ? 1 + (random % 9) : usual };
  });
  return days.reverse();
}

const language = (name, color, size) => ({ name, color, size });

const COMMITS = 640;

const exampleUser = (login, createdAt, year, days) => ({
  login,
  name: login,
  createdAt,
  followers: 42,
  organizations: 1,
  pullRequests: 87,
  merged: 74,
  issues: 31,
  contributedTo: 12,
  discussions: 5,
  answers: 2,
  commits: COMMITS,
  private: 0,
  reviews: 18,
  years: [year],
  days,
});

function exampleRepositories(createdAt) {
  const repository = (name, stars, languages) => ({ name, fork: false, createdAt, stars, languages });
  return [
    repository("one", 96, [
      language("JavaScript", "#f1e05a", 52000),
      language("CSS", "#663399", 9000),
      language("HTML", "#e34c26", 14000),
    ]),
    repository("two", 27, [language("Python", "#3572A5", 31000), language("Shell", "#89e051", 4000)]),
    repository("three", 5, [language("TypeScript", "#3178c6", 23000)]),
  ];
}

const exampleRepository = (owner) => ({
  name: "",
  owner,
  description: "The description of the repository",
  archived: false,
  template: false,
  stars: 96,
  forks: 14,
  language: { name: "JavaScript", color: "#f1e05a" },
});

const exampleContributed = (login) => [
  { owner: "octo-org", name: "website", stars: 2140, commits: 18 },
  { owner: "octo-org", name: "toolbox", stars: 865, commits: 47 },
  { owner: login, name: "one", stars: 96, commits: 320 },
  { owner: login, name: "two", stars: 27, commits: 150 },
  { owner: "hubot", name: "scripts", stars: 12, commits: 6 },
];

const exampleWakatime = () => ({
  range: "last_7_days",
  since: "last week",
  visible: true,
  languages: [
    { name: "TypeScript", seconds: 45900 },
    { name: "Python", seconds: 21600 },
    { name: "CSS", seconds: 9300 },
    { name: "Bash", seconds: 4500 },
    { name: "Markdown", seconds: 2700 },
    { name: "JSON", seconds: 900 },
  ],
});

export function example(login, last) {
  const year = Number(last.slice(0, 4));
  const since = `${year - 4}-03-14T00:00:00Z`;
  const days = exampleDays(last);
  return {
    user: exampleUser(login, since, year, days),
    repositories: exampleRepositories(since),
    repository: exampleRepository(login),
    contributed: exampleContributed(login),
    wakatime: exampleWakatime(),
    years: [{ year, commits: COMMITS, days }],
  };
}
