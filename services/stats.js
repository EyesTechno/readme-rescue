import { isReadmeStats, noEffect } from "../src/readme-stats.js";

export default {
  id: "stats",
  name: "GitHub Readme Stats",
  card: "stats",
  user: "username",
  matches: (url) => isReadmeStats(url) && /^\/api\/?$/.test(url.pathname),
  noEffect,
};
