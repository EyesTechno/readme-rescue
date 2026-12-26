// Reads the README of a profile, and asks GitHub which of its images people can see now.
import { t, lang } from "./i18n.js";
import { FOLDER } from "../src/rewrite.js";
import { PATH } from "../src/workflow.js";

// Answers are kept for 5 minutes in this tab, to save requests from GitHub's limit.
async function api(path, accept, fresh = false) {
  const key = `readme-rescue:${accept}:${path}`;
  try {
    const hit = JSON.parse(sessionStorage.getItem(key));
    if (!fresh && hit && Date.now() - hit.at < 300000) return hit.body;
  } catch { /* blocked storage */ }
  // Without "no-store", the browser can give the answer of one format to the other: the address is the same.
  const answer = await fetch("https://api.github.com/" + path, { headers: { Accept: accept }, cache: "no-store" }).catch(() => { throw new Error(t.offline); });
  if (answer.status === 404) throw Object.assign(new Error(t.missing), { missing: true });
  if (answer.status === 403 || answer.status === 429) {
    const reset = Number(answer.headers.get("x-ratelimit-reset")) * 1000;
    throw new Error(t.limit(reset ? new Date(reset).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) : ""));
  }
  if (!answer.ok) throw new Error(t.failed);
  const body = await answer.text();
  try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), body })); } catch { /* blocked storage */ }
  return body;
}

export const same = (address) => { try { return new URL(address.trim()).href.replace(/(%20|\s)+/g, ""); } catch { return address.trim(); } };

export async function loadProfile(user) {
  const path = `repos/${user}/${user}/readme`;
  const [file, html] = await Promise.all([api(path, "application/vnd.github+json").then(JSON.parse), api(path, "application/vnd.github.html")]);
  const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, "")), (letter) => letter.charCodeAt(0));
  let readme;
  try { readme = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { throw new Error(t.encoding); }
  const [, owner, repository, branch] = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(file.html_url.slice(0, -encodeURI(file.path).length - 1)) || [];

  // Whoever changed the name of the account but not the one of the repository has no README on the profile.
  if (owner?.toLowerCase() !== repository?.toLowerCase()) throw new Error(t.missing);

  // GitHub shows other people's images through its own proxy. Asking there gives what visitors see, and the other servers never see this visitor.
  const images = new Map();
  for (const image of new DOMParser().parseFromString(html, "text/html").querySelectorAll("img, source")) {
    const original = image.dataset.canonicalSrc, proxy = image.getAttribute("src") || image.getAttribute("srcset");
    if (original && proxy?.startsWith("https://camo.githubusercontent.com/")) images.set(same(image.localName === "source" ? original.split(/\s/)[0] : original), proxy);
  }
  return { readme, path: file.path, owner, repository, branch, images };
}

// False only if GitHub says that there is no user with that name, or that it is an organization. The action cannot draw either.
export const isUser = (user) => api(`users/${encodeURIComponent(user)}`, "application/vnd.github+json").then((body) => JSON.parse(body).type === "User", (error) => !error.missing);

// A file or a folder of the profile repository as it is now, or null if it is not there.
const read = ({ owner, repository, branch }, path, accept) => api(`repos/${owner}/${repository}/contents/${path}?ref=${encodeURIComponent(branch)}`, accept, true).catch((error) => { if (error.missing) return null; throw error; });

// The names of the pictures that the action has already saved.
export const pictures = async (profile, folder = FOLDER) => new Set(JSON.parse(await read(profile, folder, "application/vnd.github+json") ?? "[]").map((file) => file.name));
export const savedWorkflow = (profile) => read(profile, PATH, "application/vnd.github.raw+json");

const tries = (address) => new Promise((done) => {
  const image = new Image(), timer = setTimeout(() => finish("unsure"), 15000);
  const finish = (state) => { clearTimeout(timer); image.onload = image.onerror = null; done(state); };
  image.onload = () => finish("works");
  image.onerror = () => finish("broken");
  image.referrerPolicy = "no-referrer";
  image.src = address;
});

// Asks twice before saying that an image is broken.
export async function check(address, wait = 1500) {
  const first = await tries(address);
  if (first !== "broken") return first;
  await new Promise((done) => setTimeout(done, wait));
  return tries(`${address}?again`);
}
