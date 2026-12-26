// Loads every module of a folder, so there is no list to update. On the page, build.js writes one.
import { readdir } from "node:fs/promises";

export async function load(folder) {
  const files = (await readdir(new URL(`../${folder}/`, import.meta.url))).filter((file) => file.endsWith(".js")).sort();
  return Promise.all(files.map(async (file) => (await import(`../${folder}/${file}`)).default));
}
