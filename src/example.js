// Made-up numbers, always the same, to show how a card looks before the action draws the real one.
import { move } from "./days.js";

export function example(login, last) {
  const days = [];
  let seed = 7;
  for (let i = 0; i < 365; i++) {
    seed = (seed * 16807) % 2147483647;
    days.unshift({ date: move(last, -i), count: i < 12 ? 1 + (seed % 9) : seed % 5 < 2 ? 0 : seed % 13 });
  }
  const language = (name, color, size) => ({ name, color, size }), since = `${last.slice(0, 4) - 4}-03-14T00:00:00Z`;
  const repository = (name, stars, languages) => ({ name, fork: false, createdAt: since, stars, languages });
  return {
    user: { login, name: login, createdAt: since, followers: 42, organizations: 1, pullRequests: 87, merged: 74, issues: 31, contributedTo: 12, discussions: 5, answers: 2, commits: 640, private: 0, reviews: 18, years: [Number(last.slice(0, 4))], days },
    repositories: [
      repository("one", 96, [language("JavaScript", "#f1e05a", 52000), language("CSS", "#663399", 9000), language("HTML", "#e34c26", 14000)]),
      repository("two", 27, [language("Python", "#3572A5", 31000), language("Shell", "#89e051", 4000)]),
      repository("three", 5, [language("TypeScript", "#3178c6", 23000)]),
    ],
    repository: { name: "", owner: login, description: "The description of the repository", archived: false, template: false, stars: 96, forks: 14, language: { name: "JavaScript", color: "#f1e05a" } },
    contributed: [["octo-org", "website", 2140, 18], ["octo-org", "toolbox", 865, 47], [login, "one", 96, 320], [login, "two", 27, 150], ["hubot", "scripts", 12, 6]].map(([owner, name, stars, commits]) => ({ owner, name, stars, commits })),
    wakatime: { range: "last_7_days", since: "last week", visible: true, languages: [["TypeScript", 45900], ["Python", 21600], ["CSS", 9300], ["Bash", 4500], ["Markdown", 2700], ["JSON", 900]].map(([name, seconds]) => ({ name, seconds })) },
    years: [{ year: Number(last.slice(0, 4)), commits: 640, days }],
  };
}
