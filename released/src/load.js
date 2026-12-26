// Loads every module of a folder, so there is no list to update. On the page, build.js writes one.
import { readdir } from "node:fs/promises";

export async function load(folder) {
  const all = await readdir(new URL(`../${folder}/`, import.meta.url));
  const files = all.filter((file) => file.endsWith(".js")).sort();
  const modules = await Promise.all(files.map((file) => import(`../${folder}/${file}`)));
  return modules.map((module) => module.default);
}
