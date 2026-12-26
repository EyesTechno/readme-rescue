import service from "../../services/contributed.js";
import { testAddresses } from "../helpers.js";

testAddresses(service, {
  known: [
    "https://github-contributor-stats.vercel.app/api?username=a&limit=5&theme=dark&combine_all_yearly_contributions=true",
    "https://github-contributor-stats.vercel.app/api/?username=a",
    "https://github-contributor-stats-two.vercel.app/api?username=a",
  ],
  others: [
    "https://github-readme-stats.vercel.app/api?username=a",
    "https://github-contributor-stats.vercel.app/",
    "https://example.com/github-contributor-stats/api?username=a",
  ],
});
