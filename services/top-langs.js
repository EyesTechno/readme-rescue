import { isReadmeStats } from "../src/readme-stats.js";

export default {
  id: "top-langs",
  name: "GitHub Readme Stats, languages",
  card: "top-langs",
  user: "username",
  matches: (url) => isReadmeStats(url) && /^\/api\/top-langs\/?$/.test(url.pathname),
  lost: ["role", "hide_values"],
};
