// Writes the workflow file that draws the cards.
import { ACTION } from "./release.js";

export const PATH = ".github/workflows/profile-cards.yml";

// The action in a workflow. Only the versions this page wrote have the number after the commit.
const USES = /EyesTechno\/readme-rescue@[^\s#]+(?:[ \t]+# v(\d+\.\d+\.\d+))?/g;
const older = (one, other) => one.localeCompare(other, "en", { numeric: true }) < 0;

// The minute depends on the username, so not every profile asks at the same time.
export function workflow(list, owner) {
  const minute = [...owner.toLowerCase()].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 59, 7) + 1;
  return `name: Profile cards

on:
  schedule:
    - cron: "${minute} 5 * * *"
  workflow_dispatch:
  push:
    paths:
      - ${PATH}

permissions: {}

concurrency: profile-cards

jobs:
  draw:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: ${ACTION}
        with:
          cards: |
${list.map((line) => `            ${line}`).join("\n")}
`;
}

// The cards of a workflow written before: which file each one has. Null if it is not clear enough to change it safely.
export function readWorkflow(text) {
  const lines = text.split("\n"), starts = lines.flatMap((line, i) => (/^\s*cards:\s*\|[+-]?\s*$/.test(line) ? [i] : []));
  if (starts.length !== 1 || (text.match(USES) || []).length !== 1 || /^\s*username:/m.test(text)) return null;
  const depth = (line) => /^ */.exec(line)[0].length, [start] = starts, known = new Map();
  let last = start;
  for (let i = start + 1; i < lines.length && (!lines[i].trim() || depth(lines[i]) > depth(lines[start])); i++) if (lines[i].trim()) last = i;
  if (last === start) return null;
  for (const line of lines.slice(start + 1, last + 1)) {
    const [, file, recipe] = /^([^\s#]\S*\.svg)\s*:\s*(\S+)$/.exec(line.trim()) || [];
    if (file) known.set(recipe, file);
  }
  return { known, last, indent: " ".repeat(depth(lines[start + 1])) };
}

// The same workflow with the cards it does not have. A new card can need a newer action, so an older version is changed too.
export function addCards(text, list) {
  const { known, last, indent } = readWorkflow(text), end = text.includes("\r\n") ? "\r" : "";
  const lines = text.split("\n"), fresh = list.filter((line) => known.get(line.slice(line.indexOf(": ") + 2)) !== line.slice(0, line.indexOf(": ")));
  if (!fresh.length) return text;
  if (end && !lines[last].endsWith(end)) lines[last] += end;
  lines.splice(last + 1, 0, ...fresh.map((line, i) => indent + line + (last + 1 === lines.length && i === fresh.length - 1 ? "" : end)));
  return lines.join("\n").replace(USES, (all, version) => (version && older(version, ACTION.split("# v")[1]) ? ACTION : all));
}
