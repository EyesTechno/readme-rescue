// Copies the page to _site and writes the list of cards and services that a browser cannot read from a folder.
// With "--released", the page has the cards of the version that new workflows use, so it never shows or offers what that action cannot draw.
import { execFileSync } from "node:child_process";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { example } from "./src/example.js";
import { load } from "./src/load.js";
import { ACTION } from "./src/release.js";

const root = import.meta.dirname, site = join(root, "_site"), git = (...args) => execFileSync("git", args, { cwd: root, maxBuffer: 1e8 });
await rm(site, { recursive: true, force: true });
await mkdir(site);
for (const path of ["index.html", "style.css", "page", "src", "cards", "services", "themes"]) await cp(join(root, path), join(site, path), { recursive: true });

let cards = await load("cards"), place = "../cards";
if (process.argv.includes("--released")) {
  const commit = /@([0-9a-f]{40}) /.exec(ACTION)[1], released = join(site, "released");
  try { git("cat-file", "-e", `${commit}^{commit}`); } catch { git("fetch", "--quiet", "--depth=1", "https://github.com/EyesTechno/readme-rescue.git", commit); }
  for (const path of git("ls-tree", "-r", "--name-only", commit, "cards", "src", "themes").toString().trim().split("\n")) {
    await mkdir(join(released, path, ".."), { recursive: true });
    await writeFile(join(released, path), git("show", `${commit}:${path}`));
  }
  const files = git("ls-tree", "--name-only", commit, "cards/").toString().trim().split("\n");
  // Without "type": "module" around, Node.js needs this file to read them. The page does not use it.
  await writeFile(join(released, "package.json"), '{ "type": "module" }\n');
  cards = await Promise.all(files.map(async (path) => (await import(pathToFileURL(join(released, path)))).default));
  place = "../released/cards";
  // The numbers of the preview are new and the cards are not: better to stop here than on the page.
  const now = new Date("2026-01-01");
  for (const card of cards) if (!card.render(example("octocat", "2026-01-01"), {}, { now }).includes("<svg")) throw new Error(`${card.id} cannot draw the example`);
}

const ready = cards.map((card) => card.id), services = (await load("services")).filter((service) => ready.includes(service.card)).map((service) => service.id);
const lines = (name, from, ids) => ids.map((id, i) => `import ${name}${i} from "${from}/${id}.js";`).join("\n") + `\nexport const ${name} = [${ids.map((_, i) => name + i).join(", ")}];\n`;
await writeFile(join(site, "page", "list.js"), lines("cards", place, ready) + lines("services", "../services", services));
