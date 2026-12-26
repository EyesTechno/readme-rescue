import { isReadmeStats, noEffect } from "../src/readme-stats.js";

export default {
  id: "pin",
  name: "GitHub Readme Stats, repository",
  card: "pin",
  user: "username",
  matches: (url) =>
    isReadmeStats(url) && /^\/api\/pin\/?$/.test(url.pathname) && Boolean(url.searchParams.get("repo")?.trim()),
  noEffect: [...noEffect, "show_icons"],
};
