# readme-rescue

Finds the broken cards in a GitHub profile README and gives you the same README with working ones.

**Try it:** https://eyestechno.github.io/readme-rescue/

![Stats of EyesTechno, drawn by the action](demo/stats.svg)

Several services that draw cards for profiles have stopped, and their images are now empty. Type a username and the page shows which ones visitors cannot see. Then it gives you two things to copy:

1. A workflow for your profile repository. Once a day, it draws the cards as SVG files there.
2. Your README, with the addresses of the broken cards changed. Everything else stays the same, byte for byte.

The pictures are yours, so there is no other server that can go away. There is no login and no personal token.

If another card breaks later, check the profile again: the page reads the workflow you have and adds the new cards to it.

## Cards

| Card | Replaces | What it counts |
| --- | --- | --- |
| [stats](docs/cards/stats.md) | [GitHub Readme Stats](docs/services/stats.md) | Stars, commits, pull requests, issues |
| [top-langs](docs/cards/top-langs.md) | [GitHub Readme Stats, languages](docs/services/top-langs.md) | Bytes of public code |
| [streak](docs/cards/streak.md) | [GitHub Readme Streak Stats](docs/services/streak.md) | Days in a row with contributions |
| [trophies](docs/cards/trophies.md) | [GitHub Profile Trophy](docs/services/trophies.md) | A rank for each number |
| [activity-graph](docs/cards/activity-graph.md) | [GitHub Readme Activity Graph](docs/services/activity-graph.md) | Contributions of the last days |
| [pin](docs/cards/pin.md) | [GitHub Readme Stats, repository](docs/services/pin.md) | Stars and forks of one repository |
| [contributed](docs/cards/contributed.md) | [GitHub Repository Contribution Stats](docs/services/contributed.md) | Commits in each repository, and its stars |
| [wakatime](docs/cards/wakatime.md) | [GitHub Readme Stats, WakaTime](docs/services/wakatime.md) | Time in each language, from a public WakaTime profile |

They keep most options of the original, and its themes. Without a theme, they follow the light or dark mode of the visitor. The design is new, so they do not look exactly the same. See them all in the [demo](demo/README.md).

## The workflow

The page writes it for you. By hand, it is this one, in `.github/workflows/profile-cards.yml`:

```yaml
name: Profile cards

on:
  schedule:
    - cron: "59 5 * * *"
  workflow_dispatch:
  push:
    paths:
      - .github/workflows/profile-cards.yml

permissions: {}

concurrency: profile-cards

jobs:
  draw:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: EyesTechno/readme-rescue@ed4a457c7f8dd67c5f6d00f5cc85c77c1a805652 # v0.4.0
        with:
          cards: |
            profile-cards/stats.svg: stats?theme=dark&show_icons=true
            profile-cards/streak.svg: streak
```

Each line is a file and its card, with the options after `?`. If you write another `username` there, it draws that account.

- It needs `contents: write` to save the pictures, and nothing else.
- It only writes the files in that list, in one commit, and only if they changed. If one of them exists and was not drawn by it, it stops.
- Its commits do not start other workflows.
- If GitHub fails, the last pictures stay, and the run says what happened.

## MCP server

The same check and repair, for any MCP client. It needs [Node.js](https://nodejs.org) 22 or later, and there is nothing to install before:

```json
{
  "mcpServers": {
    "readme-rescue": {
      "command": "npx",
      "args": ["-y", "github:EyesTechno/readme-rescue", "mcp"]
    }
  }
}
```

| Tool | What it gives |
| --- | --- |
| `check_profile_readme` | Which images of a profile are broken, and which card or address repairs each one |
| `repair_profile_readme` | The README with only the broken addresses changed, the workflow, and what to do with them |

Both take a username. They also take the text of a README that is not on GitHub yet: it goes to GitHub's API, which says how it would look and does not save it. The files of its own repository, such as `img/cat.png`, are not checked then, because nobody knows where they are.

- It never writes to GitHub or to your computer. It gives the texts, and you save them.
- It only asks `api.github.com` and the servers where GitHub has the images, and only offers cards that the version in the workflow can draw.
- GitHub allows 60 requests per hour without a token, and a call uses from 2 to 5, or more if the cards are about other accounts. At the limit, it says when to try again. To have more, put a token without any permission in the variable `README_RESCUE_TOKEN`. It reads no other token, and never shows it.
- A README is written by someone else, and its text can try to give orders to the client that reads it. The results are data: look at the changes before you save them.
- The page draws each image to know if it works. The server only looks at what the proxy answers, so a damaged picture counts as working. But it can read two things that the page cannot: if a server is only busy, and if a badge says that it was not found or is retired.

## How often it is wrong

Measured in December 2026 on public READMEs chosen at random, and not used to write it. Half are profiles and half are projects:

| | Named as broken | Right | Right, but useless | Unclear | Wrong | Missed |
| --- | --- | --- | --- | --- | --- | --- |
| 200 READMEs, before | 124 | 117 | 5 | 2 | 0 | 13 |
| The same 200, after correcting the causes | 135 | 128 | 6 | 1 | 0 | 1 |
| 50 other READMEs, after correcting the causes | 50 | 45 | 2 | 3 | 0 | 3 |

The last row is the one to trust, because the corrections were made with the first 200. There, it also said "no answer" about one picture that works. That one, and two of the three that it missed, were corrected later. The third is a card that loads, but only says that the user does not exist.

How it was done:

- The rule was written first: random dates in the search of GitHub, in five groups of followers for the profiles and five of stars for the projects. The 100 projects are in 26 languages.
- Every picture that it named was asked for again at two moments, about an hour apart: to its own server and to the proxy of GitHub, which is what visitors see. The ones that it called fine were asked for once more, and their text was searched for errors. For the files on GitHub of the first 200, only some at random.
- "Useless" is true, but nobody can act on it: the tool cannot take the picture out of the README by itself, or it is an invisible one that counts visits. "Unclear" is a card whose server has stopped, but the proxy still shows an old copy of it at times. One of the first 200 was a badge whose server refuses the proxy: now it says "no answer".
- The new addresses that the quick way gives were asked for too. In the first 200, 81 of 82 showed the right card, and the other one was corrected. In the other 50, all 21 did.
- These are the numbers of the MCP server. The page misses a few more, because it cannot read what a badge says.
- The badges of travis-ci.org that say "unknown" count as working here, but that site has closed.

Later, 412 other profiles were measured, with 3,921 pictures. Here the tool read the answers of the proxy, saved before:

- It named 365 as broken. All were still broken when they were asked for again, more than an hour later.
- It called 10 "no answer". Three are cards of servers that never answered in time. The other seven work: the program that saved the answers could not read them, because they are too big or have a space in their name.
- A search for errors in the ones that it called fine found three that it missed. They are cards of tools that it does not know: they load, but only show an error.
- The quick way gave 299 new addresses. 294 drew the card. Three were of repositories that do not exist any more. The other two had a background that the new server refuses, and that was corrected.

## What it does not do

- It does not change cards that work or links. If another image is broken, you can choose to remove it: the page never does it by itself. For a few, it offers the address where the same picture is now: the icons that Devicon took out, the logo of Flask in Vector Logo Zone, the sizes that Wikimedia does not give any more, and the addresses with a space that GitHub cannot read. It does not ask for the new address before.
- The page cannot read what a picture says. It knows the error of GitHub Readme Stats by its size. Any other card that loads counts as working, even if it shows an error. The server reads some more errors, but not those of every tool.
- It does not count private repositories. No personal token means no private numbers, except the contributions you chose to show on your profile.
- The cards are in English. Stats, languages and streak can also be in Spanish or Portuguese, with `locale=es` or `locale=pt`.
- GitHub stops scheduled workflows in repositories without activity for 60 days. If it happens, turn it on again in the Actions tab.

## Other ways

- To keep the original design, change only the server of each card. The page does it too, below the steps, with the ones in [live.js](src/live.js). It is quicker and needs no workflow, but they are still someone else's servers.
- [github-readme-stats-action](https://github.com/stats-organization/github-readme-stats-action) draws the original stats, languages and pins in your repository.

## Contributing

Each card and each service is one file. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to add one.

The colours of the themes, the rank and what each trophy needs come from the original projects, under the MIT License: see [THIRD-PARTY.md](THIRD-PARTY.md). Not affiliated with them or with GitHub.

Released under the MIT License.
