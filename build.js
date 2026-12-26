// Copies the page to _site and writes the list of cards and services that a browser cannot read from a folder.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { load } from "./src/load.js";
import { isReleased } from "./src/release.js";

const root = import.meta.dirname, site = join(root, "_site");
await rm(site, { recursive: true, force: true });
await mkdir(site);
for (const path of ["index.html", "style.css", "page", "src", "cards", "services", "themes"]) await cp(join(root, path), join(site, path), { recursive: true });

const ready = (await load("cards")).filter((card) => isReleased(card)).map((card) => card.id);
const cards = ready.map((id) => `${id}.js`), services = (await load("services")).filter((service) => ready.includes(service.card)).map((service) => `${service.id}.js`);
const lines = (folder, files) => files.map((file, i) => `import ${folder}${i} from "../${folder}/${file}";`).join("\n") + `\nexport const ${folder} = [${files.map((_, i) => folder + i).join(", ")}];\n`;
await writeFile(join(site, "page", "list.js"), lines("cards", cards) + lines("services", services));
