// Copies the page to _site and writes the list of cards and services that a browser cannot read from a folder.
// With "--released", the page has the cards of the version that new workflows use, so it never shows or offers what
// that action cannot draw.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { example } from "./src/example.js";
import { load } from "./src/load.js";

const PARTS = ["index.html", "style.css", "page", "src", "cards", "services", "themes"];
const root = import.meta.dirname;
const site = join(root, "_site");
// "node pin.js" makes that copy. A test says if it is another version.
const folder = process.argv.includes("--released") ? "released/cards" : "cards";

// The numbers of the example are new and the released cards are not: better to stop here than on the page.
function checkExample(card) {
  const picture = card.render(example("octocat", "2026-01-01"), {}, { now: new Date("2026-01-01") });
  if (!picture.includes("<svg")) throw new Error(`${card.id} cannot draw the example`);
}

// A module that exports all the ones of a folder, in a list with that name.
function writeList(name, folder, ids) {
  const imports = ids.map((id, i) => `import ${name}${i} from "../${folder}/${id}.js";`);
  const names = ids.map((id, i) => name + i);
  return `${imports.join("\n")}\nexport const ${name} = [${names.join(", ")}];\n`;
}

const cards = (await load(folder)).map((card) => {
  checkExample(card);
  return card.id;
});
const services = (await load("services")).filter((service) => cards.includes(service.card)).map(({ id }) => id);

await rm(site, { recursive: true, force: true });
await mkdir(site);
const parts = folder === "cards" ? PARTS : [...PARTS, "released"];
for (const path of parts) await cp(join(root, path), join(site, path), { recursive: true });
await writeFile(
  join(site, "page", "list.js"),
  writeList("cards", folder, cards) + writeList("services", "services", services),
);
