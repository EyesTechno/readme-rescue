// Commits the cards that changed, in one commit, through the API. It never touches another file.
import { createHash } from "node:crypto";
import { MARK } from "./svg.js";

const blobId = (text) => { const body = Buffer.from(text); return createHash("sha1").update(`blob ${body.length}\0`).update(body).digest("hex"); };

const HEAD = (count) => `query($owner: String!, $name: String!, $branch: String!${Array.from({ length: count }, (_, i) => `, $p${i}: String!`).join("")}) { repository(owner: $owner, name: $name) {
  ref(qualifiedName: $branch) { target { oid } } ${Array.from({ length: count }, (_, i) => `f${i}: object(expression: $p${i}) { ... on Blob { oid text } }`).join(" ")}
} }`;
const COMMIT = "mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { url } } }";

// GitHub has two answers when the branch moved, and one of them looks like a missing permission: "is at <commit> but expected <commit>".
const moved = ({ type, message }) => type === "STALE_DATA" || /but expected [0-9a-f]{40}|expected .*(head|branch)/i.test(message);

export async function publish(graphql, { repository, branch, files, wait }) {
  const [owner, name] = repository.split("/");
  for (let attempt = 1; ; attempt++) {
    const paths = Object.fromEntries(files.map(({ file }, i) => [`p${i}`, `refs/heads/${branch}:${file}`]));
    const { repository: now } = await graphql(HEAD(files.length), { owner, name, branch: `refs/heads/${branch}`, ...paths });
    if (!now?.ref) throw new Error(`The branch "${branch}" is not in ${repository}. Run the workflow from a branch.`);
    const changed = files.filter(({ svg, file }, i) => {
      const old = now[`f${i}`];
      if (old && !old.text?.includes(MARK)) throw new Error(`"${file}" already exists and is not a card of readme-rescue, so it was left alone. Choose another name for the card.`);
      return old?.oid !== blobId(svg);
    });
    if (!changed.length) return { changed: [] };
    const input = {
      branch: { repositoryNameWithOwner: repository, branchName: branch }, expectedHeadOid: now.ref.target.oid,
      message: { headline: "Update the profile cards [skip ci]" },
      fileChanges: { additions: changed.map(({ file, svg }) => ({ path: file, contents: Buffer.from(svg).toString("base64") })) },
    };
    try {
      const { createCommitOnBranch: { commit } } = await graphql(COMMIT, { input });
      return { changed: changed.map((one) => one.file), url: commit.url };
    } catch (error) {
      // Someone pushed in the meantime: look again and retry. Not all at the same time, if there are several runs.
      if (attempt < 6 && moved(error)) { await wait(attempt * (0.5 + Math.random())); continue; }
      if (/not accessible by integration/i.test(error.message)) throw new Error('The workflow cannot write to the repository. Add "permissions: contents: write" to the job.');
      throw new Error(`The cards could not be saved. ${error.message}`);
    }
  }
}
