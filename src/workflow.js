// Writes the workflow file that draws the cards.
import { ACTION } from "./release.js";

export const PATH = ".github/workflows/profile-cards.yml";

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
