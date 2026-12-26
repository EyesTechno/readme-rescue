import service from "../../services/activity-graph.js";
import { testAddresses } from "../helpers.js";

testAddresses(service, {
  known: [
    "https://github-readme-activity-graph.vercel.app/graph?username=a",
    "https://activity-graph.herokuapp.com/graph?username=a",
    "https://denvercoder1-activity-graph.herokuapp.com/graph/?username=a",
  ],
  others: [
    "https://github-readme-activity-graph.vercel.app/?username=a",
    "https://github.com/Ashutosh00710/github-readme-activity-graph/graph",
  ],
});
