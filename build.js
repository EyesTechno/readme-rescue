// Copies the page to _site and writes the list of cards and services that a browser cannot read from a folder.
// With "--released", the page has the cards of the version that new workflows use, so it never shows or offers what that action cannot draw.
import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { example } from "./src/example.js";
import { load } from "./src/load.js";

const root = import.meta.dirname, site = join(root, "_site");
await rm(site, { recursive: true, force: true });
await mkdir(site);
for (const path of ["index.html", "style.css", "page", "src", "cards", "services", "themes"]) await cp(join(root, path), join(site, path), { recursive: true });

let cards = await load("cards"), place = "../cards";
if (process.argv.includes("--released")) {
  // The copy that "node pin.js" makes of that version. A test says if it is another one.
  const released = join(site, "released"), files = (await readdir(join(root, "released", "cards"))).sort();
  await cp(join(root, "released"), released, { recursive: true });
  cards = await Promise.all(files.map(async (path) => (await import(pathToFileURL(join(released, "cards", path)))).default));
  place = "../released/cards";
  // The numbers of the preview are new and the cards are not: better to stop here than on the page.
  const now = new Date("2026-01-01");
  for (const card of cards) if (!card.render(example("octocat", "2026-01-01"), {}, { now }).includes("<svg")) throw new Error(`${card.id} cannot draw the example`);
}

const ready = cards.map((card) => card.id), services = (await load("services")).filter((service) => ready.includes(service.card)).map((service) => service.id);
const lines = (name, from, ids) => ids.map((id, i) => `import ${name}${i} from "${from}/${id}.js";`).join("\n") + `\nexport const ${name} = [${ids.map((_, i) => name + i).join(", ")}];\n`;
await writeFile(join(site, "page", "list.js"), lines("cards", place, ready) + lines("services", "../services", services));
