import { isReadmeStats, noEffect } from "../src/readme-stats.js";

export default {
  id: "wakatime",
  name: "GitHub Readme Stats, WakaTime",
  card: "wakatime",
  user: "username",
  site: "WakaTime",
  // With "api_domain" the numbers are in another server, not in WakaTime.
  matches: (url) => isReadmeStats(url) && /^\/api\/wakatime\/?$/.test(url.pathname) && /^(wakatime\.com\/?)?$/.test(url.searchParams.get("api_domain") ?? ""),
  noEffect: [...noEffect, "api_domain", "show_icons", "icon_color", "range", "v"],
};
