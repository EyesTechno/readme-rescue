// The rank of github-readme-stats, so nobody gets another letter. MIT, (c) 2020 Anurag Hazra. See THIRD-PARTY.md.
const LEVELS = [[1, "S"], [12.5, "A+"], [25, "A"], [37.5, "A-"], [50, "B+"], [62.5, "B"], [75, "B-"], [87.5, "C+"], [100, "C"]];
const quick = (value) => 1 - 2 ** -value;
const slow = (value) => value / (1 + value);

// "top" is the percentage of people at this level or above, by that formula. It is not measured.
export function rank({ commits, pullRequests, issues, reviews, stars, followers }, allCommits = false) {
  const points = 2 * quick(commits / (allCommits ? 1000 : 250)) + 3 * quick(pullRequests / 50) + quick(issues / 25) + quick(reviews / 2) + 4 * slow(stars / 50) + slow(followers / 10);
  const top = 100 * (1 - points / 12);
  return { level: LEVELS.find(([limit]) => top <= limit)?.[1] ?? "C", top };
}
