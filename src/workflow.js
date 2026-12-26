// Writes the workflow file that draws the cards.
import { ACTION } from "./release.js";

export const PATH = ".github/workflows/profile-cards.yml";

// The action in a workflow. Only the versions this page wrote have the number after the commit.
const USES = /EyesTechno\/readme-rescue@[^\s#]+(?:[ \t]+# v(\d+\.\d+\.\d+))?/g;
const isOlder = (one, other) => one.localeCompare(other, "en", { numeric: true }) < 0;

// The minute depends on the username, so not every profile asks at the same time.
const minuteFor = (owner) =>
  [...owner.toLowerCase()].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 59, 7) + 1;

export function workflow(list, owner) {
  return `name: Profile cards

on:
  schedule:
    - cron: "${minuteFor(owner)} 5 * * *"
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

const indentOf = (line) => /^ */.exec(line)[0].length;

// The place of the last line of the block that starts in a line: the ones below with more space before.
function blockEnd(lines, start) {
  let last = start;
  for (let i = start + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    if (indentOf(lines[i]) <= indentOf(lines[start])) break;
    last = i;
  }
  return last;
}

// "folder/file.svg: card?option=value" as { file, recipe }.
function readCard(line) {
  const [, file, recipe] = /^([^\s#]\S*\.svg)\s*:\s*(\S+)$/.exec(line.trim()) || [];
  return { file, recipe };
}

// The cards of a workflow written before: "known" says which file each one has. "last" is the place of the last line
// of the list, and "indent" the space before each one. Null if it is not clear enough to change it safely.
export function readWorkflow(text) {
  const lines = text.split("\n");
  const starts = [...lines.keys()].filter((i) => /^\s*cards:\s*\|[+-]?\s*$/.test(lines[i]));
  const uses = text.match(USES) || [];
  const hasUsername = /^\s*username:/m.test(text);
  if (starts.length !== 1 || uses.length !== 1 || hasUsername) return null;

  const [start] = starts;
  const last = blockEnd(lines, start);
  if (last === start) return null;
  const cards = lines.slice(start + 1, last + 1).map(readCard);
  const known = new Map(cards.filter(({ file }) => file).map(({ file, recipe }) => [recipe, file]));
  return { known, last, indent: " ".repeat(indentOf(lines[start + 1])) };
}

// The same workflow with the cards it does not have. A new card can need a newer action, so an older version is
// changed too.
export function addCards(text, list) {
  const { known, last, indent } = readWorkflow(text);
  const isKnown = (line) => {
    const { file, recipe } = readCard(line);
    return known.get(recipe) === file;
  };
  const added = list.filter((line) => !isKnown(line));
  if (!added.length) return text;

  // The lines keep the ending of the file. The last one of a file that does not end in an empty line has none.
  const ending = text.includes("\r\n") ? "\r" : "";
  const lines = text.split("\n");
  const isAtEnd = last === lines.length - 1;
  if (ending && !lines[last].endsWith(ending)) lines[last] += ending;
  const written = added.map((line, i) => {
    const isLast = isAtEnd && i === added.length - 1;
    return indent + line + (isLast ? "" : ending);
  });
  lines.splice(last + 1, 0, ...written);

  const [, newest] = ACTION.split("# v");
  return lines.join("\n").replace(USES, (all, version) => (version && isOlder(version, newest) ? ACTION : all));
}
