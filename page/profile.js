// Reads the README of a profile, and asks GitHub which of its images people can see now.
import { t, lang } from "./i18n.js";
import { reader, twice } from "../src/profile.js";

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

const tags = (html) => Array.from(new DOMParser().parseFromString(html, "text/html").querySelectorAll("img, source"), (image) => ({ source: image.localName === "source", original: image.dataset.canonicalSrc, proxy: image.getAttribute("src") || image.getAttribute("srcset") }));

export const { loadProfile, isUser, pictures, savedWorkflow } = reader({ api, tags, t });

const tries = (address) => new Promise((done) => {
  const image = new Image(), timer = setTimeout(() => finish("unsure"), 15000);
  const finish = (state) => { clearTimeout(timer); image.onload = image.onerror = null; done(state); };
  image.onload = () => finish("works");
  image.onerror = () => finish("broken");
  image.referrerPolicy = "no-referrer";
  image.src = address;
});

export const check = twice(tries);
