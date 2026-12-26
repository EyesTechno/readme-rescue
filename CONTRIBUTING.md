# Contributing

Thanks for helping. You need Node.js 22 or later. Run `npm install` once, then `npm test`.

To see the page, run `npm start` and open http://localhost:8124. To test it in a browser, run `npx playwright install` and `npm run test:page`. If the port is taken, set another one in `PORT`.

## Where things are

| Folder | What it holds |
| --- | --- |
| `cards/` | One file per card. It gets the numbers and returns an SVG |
| `services/` | One file per kind of address to replace |
| `themes/` | The colours of the original projects |
| `src/` | What they share, and the action |
| `page/` | The page. Its texts are in `page/texts/`, one file per language |
| `mcp/` | The MCP server. `src/profile.js`, `src/rescue.js` and `src/notes.js` have what it shares with the page |
| `released/` | The cards of the version that new workflows use. Do not edit them: `node pin.js` writes them |
| `demo/` | Cards drawn by the action. Do not edit them |

There is no list of cards or services to update, so changes do not collide.

## Style

Run `npm run format` before a commit: Prettier writes the code in one way, and CI checks it.
To skip the commits that only change the format in `git blame`, run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once.

## Replace another address

Three new files: `services/<id>.js`, `test/services/<id>.test.js` and `docs/services/<id>.md`.

```js
export default {
  id: "streak",
  name: "GitHub Readme Streak Stats",
  card: "streak", // the card that replaces it
  user: "user", // the option with the username
  matches: (url) => /streak-stats/.test(url.hostname) && url.pathname === "/",
  lost: ["excludeDaysLabel"], // options that changed the original and the card does not have. The page says it
  site: "WakaTime", // only if the username is of another site and not of GitHub
};
```

`matches` gets a [URL](https://developer.mozilla.org/en-US/docs/Web/API/URL). Only one service can match each address.

## Add a card

Three new files: `cards/<id>.js`, `test/cards/<id>.test.js` and `docs/cards/<id>.md`.

```js
export default {
  id: "example",
  name: "Example",
  options: ["theme"], // the ones it uses. The page says which others are lost
  accepts: (name, value) => true, // optional: false for a value it cannot draw, so the page says it
  needs: (options) => ["repositories"], // also "years", "repository:name", "contributed" and "wakatime". "user" is there too
  render: (data, options, { now }) => "<svg>…</svg>",
};
```

`src/account.js` shows what is in `data`. `src/svg.js` has the frame and the texts, and `src/palette.js` the colours.

- The same numbers always give the same file. Do not use the current time or random values, only `now`.
- Texts go through `text` or `escape`. The name and the options can have anything.
- Colours go through `palette`, which keeps the texts readable.
- The docs say what is counted and what is not.
- Do not copy the art or the code of another project unless its license allows it, and add it to `THIRD-PARTY.md`.
- The token of GitHub Actions must be enough. Try a new field in a workflow, because it cannot read all that a personal one can.

## Add a language to the cards

Copy `src/languages/es.js`, translate it, and add it to `src/words.js`. A test says if a text is missing.

## Before you open a pull request

- `npm test` passes. It also fails if a card or a service has no tests or docs.
- The page works at 360 px wide, in light and in dark mode.
- One change per pull request.

## Release a version

1. Put the version in `package.json`, `package-lock.json`, `manifest.json` and `server.json`, also in its address. `npm test` fails if one is different. Write what is new in `.github/release-notes/v<version>.md`: without that file, the release lists the pull requests.
2. Merge everything, wait for the tests, and push the tag `v<version>` on that commit. The `Release` workflow tries the bundle of the MCP server on each system, creates the release and publishes it to the [MCP Registry](https://registry.modelcontextprotocol.io). A published version cannot be changed or published again: to fix something, release another one.
3. Put the commit and the version in `src/release.js`, so new workflows use it, and run `node pin.js`. The published page and the MCP server have the cards of that version, so what is new in `cards/`, `src/` and `themes/` shows there after this step. To see it as published, run `node build.js --released`.
