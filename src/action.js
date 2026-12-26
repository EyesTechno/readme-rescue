// What the action does: draws each card and saves the ones that changed.
import { account, client, sleep } from "./github.js";
import { load } from "./load.js";
import { publish } from "./publish.js";
import { readCardList } from "./card-list.js";

const clean = (text) => String(text).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

export async function run(env, { fetch, wait = sleep, now = new Date(), log = console.log } = {}) {
  const token = env.INPUT_TOKEN, repository = env.GITHUB_REPOSITORY;
  if (!token) throw new Error('There is no token. Remove the "token" input to use the one of the workflow.');
  if (env.GITHUB_REF_TYPE && env.GITHUB_REF_TYPE !== "branch") throw new Error("Run the workflow from a branch, not from a tag.");
  if (/^pull_request/.test(env.GITHUB_EVENT_NAME ?? "")) throw new Error("The cards are not drawn in pull requests. Use a schedule, a push or a manual run.");
  const list = readCardList(env.INPUT_CARDS ?? "", await load("cards")), graphql = client(token, { fetch, wait });
  const owner = env.INPUT_USERNAME || repository.split("/")[0], accounts = {}, files = [], problems = [];

  for (const { file, card, options } of list) {
    try {
      const login = options.username || owner, read = (accounts[login.toLowerCase()] ??= account(graphql, login, { fetch, wait }));
      files.push({ file, svg: card.render(await read(card.needs(options)), options, { now }) });
    } catch (error) {
      problems.push(`${file}: ${error.message}`);
    }
  }
  if (files.length) {
    const { changed, url } = await publish(graphql, { repository, branch: env.GITHUB_REF_NAME, files, wait });
    log(changed.length ? `Saved ${changed.join(", ")}: ${url}` : "The cards did not change.");
  }
  // A card that failed keeps its last good picture, and the run says so.
  for (const problem of problems) log(`::error::${clean(problem)}`);
  return problems.length ? 1 : 0;
}

export async function main() {
  try { process.exitCode = await run(process.env); } catch (error) {
    console.log(`::error::${clean(error.message)}`);
    process.exitCode = 1;
  }
}
