// Commits the cards that changed, in one commit, through the API. It never touches another file.
import { createHash } from "node:crypto";
import { MARK } from "./svg.js";

const ATTEMPTS = 6;

// The name that git gives to a content.
function blobId(text) {
  const body = Buffer.from(text);
  return createHash("sha1").update(`blob ${body.length}\0`).update(body).digest("hex");
}

// Asks for the last commit of the branch and for a number of files: "f0", "f1"...
function headQuery(count) {
  const numbers = Array.from({ length: count }, (_, i) => i);
  const variables = numbers.map((i) => `, $p${i}: String!`).join("");
  const files = numbers.map((i) => `f${i}: object(expression: $p${i}) { ... on Blob { oid text } }`).join(" ");
  return `query($owner: String!, $name: String!, $branch: String!${variables}) {
  repository(owner: $owner, name: $name) { ref(qualifiedName: $branch) { target { oid } } ${files} }
}`;
}
const COMMIT =
  "mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { url } } }";

// GitHub has two answers when the branch moved, and one of them looks like a missing permission: "is at <commit> but
// expected <commit>".
const hasMoved = ({ type, message }) =>
  type === "STALE_DATA" || /but expected [0-9a-f]{40}|expected .*(head|branch)/i.test(message);

// The last commit of the branch, and the files that are not as they should be.
async function compare(graphql, { repository, branch, files }) {
  const [owner, name] = repository.split("/");
  const ref = `refs/heads/${branch}`;
  const paths = Object.fromEntries(files.map(({ file }, i) => [`p${i}`, `${ref}:${file}`]));
  const { repository: now } = await graphql(headQuery(files.length), { owner, name, branch: ref, ...paths });
  if (!now?.ref) throw new Error(`The branch "${branch}" is not in ${repository}. Run the workflow from a branch.`);

  const changed = files.filter(({ svg, file }, i) => {
    const old = now[`f${i}`];
    if (old && !old.text?.includes(MARK)) {
      throw new Error(
        `"${file}" already exists and is not a card of readme-rescue, so it was left alone. ` +
          "Choose another name for the card.",
      );
    }
    return old?.oid !== blobId(svg);
  });
  return { head: now.ref.target.oid, changed };
}

async function commit(graphql, { repository, branch }, { head, changed }) {
  const input = {
    branch: { repositoryNameWithOwner: repository, branchName: branch },
    expectedHeadOid: head,
    message: { headline: "Update the profile cards [skip ci]" },
    fileChanges: {
      additions: changed.map(({ file, svg }) => ({ path: file, contents: Buffer.from(svg).toString("base64") })),
    },
  };
  const { createCommitOnBranch } = await graphql(COMMIT, { input });
  return createCommitOnBranch.commit.url;
}

// "files" are { file, svg }. Gives the names of the ones that changed, and the address of the commit.
export async function publish(graphql, { repository, branch, files, wait }) {
  for (let attempt = 1; ; attempt++) {
    const { head, changed } = await compare(graphql, { repository, branch, files });
    if (!changed.length) return { changed: [] };
    try {
      const url = await commit(graphql, { repository, branch }, { head, changed });
      return { changed: changed.map(({ file }) => file), url };
    } catch (error) {
      if (attempt === ATTEMPTS || !hasMoved(error)) throw explain(error);
    }
    // Someone pushed in the meantime: look again and retry. Not all at the same time, if there are several runs.
    await wait(attempt * (0.5 + Math.random()));
  }
}

function explain({ message }) {
  const isForbidden = /not accessible by integration/i.test(message);
  return new Error(
    isForbidden
      ? 'The workflow cannot write to the repository. Add "permissions: contents: write" to the job.'
      : `The cards could not be saved. ${message}`,
  );
}
