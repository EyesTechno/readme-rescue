// Copies to "released" the cards of the version that new workflows use, the one in src/release.js. Run it when that
// version changes.
// The page and the MCP server read them there, so they never offer what that action cannot draw.
import { execFileSync } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { ACTION } from "./src/release.js";

const REPOSITORY = "https://github.com/EyesTechno/readme-rescue.git";
const root = import.meta.dirname;
const git = (...args) => execFileSync("git", args, { cwd: root, maxBuffer: 1e8 });

function fetchCommit(commit) {
  try {
    git("cat-file", "-e", `${commit}^{commit}`);
  } catch {
    git("fetch", "--quiet", "--depth=1", REPOSITORY, commit);
  }
}

// The files of that version: [path, content].
export function released() {
  const [, commit] = /@([0-9a-f]{40}) /.exec(ACTION);
  fetchCommit(commit);
  const paths = git("ls-tree", "-r", "--name-only", commit, "cards", "src", "themes").toString().trim().split("\n");
  const files = paths.map((path) => [path, git("show", `${commit}:${path}`)]);
  // Without "type": "module" around, Node.js needs this file to read them.
  return [...files, ["package.json", '{ "type": "module" }\n']];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = join(root, "released");
  await rm(folder, { recursive: true, force: true });
  for (const [path, content] of released()) {
    const file = join(folder, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  }
}
