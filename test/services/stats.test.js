import service from "../../services/stats.js";
import { testAddresses } from "../helpers.js";

testAddresses(service, {
  known: [
    "https://github-readme-stats.vercel.app/api?username=a",
    "https://github-readme-stats.vercel.app/api/?username=a",
    "https://github-readme-stats-two-psi-45.vercel.app/api?username=a",
    "https://denvercoder1-github-readme-stats.vercel.app/api?username=a",
    "https://github-readme-stats.example.dev/api?username=a",
    "https://github-stats-extended.vercel.app/api?username=a",
  ],
  others: [
    "https://github-readme-stats.vercel.app/api/pin/?username=a&repo=b",
    "https://github-readme-stats.vercel.app/api/top-langs/?username=a",
    "https://github-readme-stats.vercel.app/api/wakatime?username=a",
    "https://github-contributor-stats.vercel.app/api?username=a",
    "https://example.com/github-readme-stats/api?username=a",
  ],
});
