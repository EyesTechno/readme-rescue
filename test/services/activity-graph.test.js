import assert from "node:assert/strict";
import { test } from "node:test";
import service from "../../services/activity-graph.js";
import { found } from "../helpers.js";

test("knows the addresses of the service and its copies", () => {
  for (const address of [
    "https://github-readme-activity-graph.vercel.app/graph?username=a",
    "https://activity-graph.herokuapp.com/graph?username=a",
    "https://denvercoder1-activity-graph.herokuapp.com/graph/?username=a",
  ]) assert.ok(found(service, address), address);
});
test("leaves the rest alone", () => {
  for (const address of [
    "https://github-readme-activity-graph.vercel.app/?username=a",
    "https://github.com/Ashutosh00710/github-readme-activity-graph/graph",
  ]) assert.ok(!found(service, address), address);
});
