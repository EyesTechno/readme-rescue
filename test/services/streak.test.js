import service from "../../services/streak.js";
import { testAddresses } from "../helpers.js";

testAddresses(service, {
  known: [
    "https://streak-stats.demolab.com?user=a",
    "https://streak-stats.demolab.com/?user=a",
    "http://github-readme-streak-stats.herokuapp.com?user=a",
    "https://nirzak-streak-stats.vercel.app/?user=a",
  ],
  others: [
    "https://github-readme-streak-stats.herokuapp.com/demo/?user=a",
    "https://example.com/streak-stats?user=a",
  ],
});
