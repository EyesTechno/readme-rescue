#!/usr/bin/env node
const USAGE = `Usage: readme-rescue mcp

Starts an MCP server over stdio. It finds the broken cards of a GitHub profile README and gives back the same README \
with working ones.
The page does the same: https://eyestechno.github.io/readme-rescue/`;

const [command, ...rest] = process.argv.slice(2);
if (command === "mcp" && !rest.length) {
  const { serve } = await import("../mcp/server.js");
  serve();
} else {
  console.error(USAGE);
  process.exitCode = command === "--help" ? 0 : 2;
}
