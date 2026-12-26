import service from "../../services/trophies.js";
import { testAddresses } from "../helpers.js";

testAddresses(service, {
  known: [
    "https://github-profile-trophy.vercel.app/?username=a",
    "https://github-profile-trophy.vercel.app?username=a",
    "https://github-profile-trophy-mine.vercel.app/?username=a",
    "https://github-trophies.vercel.app/?username=a",
  ],
  others: [
    "https://github.com/ryo-ma/github-profile-trophy",
    "https://github-profile-trophy.vercel.app/api?username=a",
  ],
});
