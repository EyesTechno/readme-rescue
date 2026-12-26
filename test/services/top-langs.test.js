import service from "../../services/top-langs.js";
import { testAddresses } from "../helpers.js";

testAddresses(service, {
  known: [
    "https://github-readme-stats.vercel.app/api/top-langs/?username=a",
    "https://github-readme-stats.vercel.app/api/top-langs?username=a",
    "https://github-stats-extended.vercel.app/api/top-langs/?username=a",
  ],
  others: [
    "https://github-readme-stats.vercel.app/api?username=a",
    "https://github-profile-summary-cards.vercel.app/api/cards/repos-per-language?username=a",
  ],
});
