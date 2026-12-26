// What the action does: draws each card and saves the ones that changed.
import { account } from "./account.js";
import { readCardList } from "./card-list.js";
import { client } from "./github.js";
import { load } from "./load.js";
import { publish } from "./publish.js";
import { sleep } from "./retry.js";

// How the log of GitHub Actions takes a text with several lines.
const escapeLog = (text) => String(text).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const logError = (log, text) => log(`::error::${escapeLog(text)}`);

function checkRun({ INPUT_TOKEN: token, GITHUB_REF_TYPE: refType, GITHUB_EVENT_NAME: event = "" }) {
  if (!token) throw new Error('There is no token. Remove the "token" input to use the one of the workflow.');
  if (refType && refType !== "branch") throw new Error("Run the workflow from a branch, not from a tag.");
  if (event.startsWith("pull_request")) {
    throw new Error("The cards are not drawn in pull requests. Use a schedule, a push or a manual run.");
  }
}

// Draws each card of the list. A problem in one does not stop the others.
async function drawAll(list, readerFor, now) {
  const files = [];
  const problems = [];
  for (const { file, card, options } of list) {
    try {
      const read = readerFor(options.username);
      files.push({ file, svg: card.render(await read(card.needs(options)), options, { now }) });
    } catch (error) {
      problems.push(`${file}: ${error.message}`);
    }
  }
  return { files, problems };
}

// Returns the exit code.
export async function run(env, { fetch, wait = sleep, now = new Date(), log = console.log } = {}) {
  checkRun(env);
  const list = readCardList(env.INPUT_CARDS ?? "", await load("cards"));
  const repository = env.GITHUB_REPOSITORY;
  const owner = env.INPUT_USERNAME || repository.split("/")[0];
  const graphql = client(env.INPUT_TOKEN, { fetch, wait });

  // Each account is read once, for all its cards.
  const readers = new Map();
  const readerFor = (username) => {
    const login = username || owner;
    const key = login.toLowerCase();
    if (!readers.has(key)) readers.set(key, account(graphql, login, { fetch, wait }));
    return readers.get(key);
  };
  const { files, problems } = await drawAll(list, readerFor, now);

  if (files.length) {
    const { changed, url } = await publish(graphql, { repository, branch: env.GITHUB_REF_NAME, files, wait });
    log(changed.length ? `Saved ${changed.join(", ")}: ${url}` : "The cards did not change.");
  }
  // A card that failed keeps its last good picture, and the run says so.
  for (const problem of problems) logError(log, problem);
  return problems.length ? 1 : 0;
}

export async function main() {
  try {
    process.exitCode = await run(process.env);
  } catch (error) {
    logError(console.log, error.message);
    process.exitCode = 1;
  }
}
