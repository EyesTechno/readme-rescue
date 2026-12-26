import { isReadmeStats, noEffect } from "../src/readme-stats.js";

export default {
  id: "top-langs",
  name: "GitHub Readme Stats, languages",
  card: "top-langs",
  user: "username",
  matches: (url) => isReadmeStats(url) && /^\/api\/top-langs\/?$/.test(url.pathname),
  noEffect: [...noEffect, "show_icons", "icon_color", "include_all_commits", "line_height"],
};
