import { isReadmeStats, noEffect } from "../src/readme-stats.js";

export default {
  id: "wakatime",
  name: "GitHub Readme Stats, WakaTime",
  card: "wakatime",
  user: "username",
  site: "WakaTime",
  matches(url) {
    // With another "api_domain", the numbers are not in WakaTime.
    const isWakaTime = /^(wakatime\.com\/?)?$/.test(url.searchParams.get("api_domain") ?? "");
    return isReadmeStats(url) && /^\/api\/wakatime\/?$/.test(url.pathname) && isWakaTime;
  },
  noEffect: [...noEffect, "api_domain", "show_icons", "icon_color", "range", "v"],
};
