import service from "../../services/wakatime.js";
import { testAddresses } from "../helpers.js";

const S = "https://github-readme-stats.vercel.app/api/wakatime";
testAddresses(service, {
  known: [
    `${S}?username=a`,
    `${S}/?username=a&layout=compact`,
    `${S}?username=a&api_domain=wakatime.com`,
    "https://github-readme-stats-fast.vercel.app/api/wakatime?username=a",
  ],
  others: [
    `${S}?username=a&api_domain=wakapi.dev`,
    "https://github-readme-stats.vercel.app/api?username=a",
    "https://wakatime.com/badge/user/a.svg",
  ],
});
