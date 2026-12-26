#!/usr/bin/env node
const [command, ...rest] = process.argv.slice(2);
if (command === "mcp" && !rest.length) (await import("../mcp/server.js")).serve();
else {
  console.error("Usage: readme-rescue mcp\n\nStarts an MCP server over stdio. It finds the broken cards of a GitHub profile README and gives back the same README with working ones.\nThe page does the same: https://eyestechno.github.io/readme-rescue/");
  process.exitCode = command === "--help" ? 0 : 2;
}
