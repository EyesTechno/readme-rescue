// The rank of github-readme-stats, so nobody gets another letter. MIT, (c) 2020 Anurag Hazra. See THIRD-PARTY.md.
// Each level is for the ones up to that percentage from the top.
const LEVELS = [
  { most: 1, level: "S" },
  { most: 12.5, level: "A+" },
  { most: 25, level: "A" },
  { most: 37.5, level: "A-" },
  { most: 50, level: "B+" },
  { most: 62.5, level: "B" },
  { most: 75, level: "B-" },
  { most: 87.5, level: "C+" },
  { most: 100, level: "C" },
];

// Both go from 0 to 1, and are a half at 1.
const quick = (value) => 1 - 2 ** -value;
const slow = (value) => value / (1 + value);

// "top" is the percentage of people at this level or above, by that formula. It is not measured.
export function rank({ commits, pullRequests, issues, reviews, stars, followers }, allCommits = false) {
  // The numbers after the first ones are the weights, which add up to 12.
  const points =
    2 * quick(commits / (allCommits ? 1000 : 250)) +
    3 * quick(pullRequests / 50) +
    quick(issues / 25) +
    quick(reviews / 2) +
    4 * slow(stars / 50) +
    slow(followers / 10);
  const top = 100 * (1 - points / 12);
  return { level: LEVELS.find(({ most }) => top <= most)?.level ?? "C", top };
}
