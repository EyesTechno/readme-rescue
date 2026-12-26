import { isReadmeStats } from "../src/readme-stats.js";

export default {
  id: "stats",
  name: "GitHub Readme Stats",
  card: "stats",
  user: "username",
  matches: (url) => isReadmeStats(url) && /^\/api\/?$/.test(url.pathname),
  lost: ["role", "repo", "owner", "contribs_include_own_repos"],
};
