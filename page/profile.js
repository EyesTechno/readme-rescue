// Reads the README of a profile, and asks GitHub which of its images people can see now.
import { PROXY_WAIT, reader, twice } from "../src/profile.js";
import { isErrorSize } from "../src/readme-stats.js";
import { lang, t } from "./i18n.js";

const KEPT = 5 * 60 * 1000;
const TIMEOUT = 15000;

// Answers are kept for 5 minutes in this tab, to save requests from GitHub's limit.
function readKept(key) {
  try {
    const kept = JSON.parse(sessionStorage.getItem(key));
    return kept && Date.now() - kept.at < KEPT ? kept.body : null;
  } catch {
    return null; // Blocked storage
  }
}

function keep(key, body) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), body }));
  } catch {
    // Blocked or full storage: the next time it is asked again.
  }
}

function limitText(headers) {
  const reset = Number(headers.get("x-ratelimit-reset")) * 1000;
  if (!reset) return t.limit("");
  return t.limit(new Date(reset).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }));
}

async function api(path, accept, fresh = false) {
  const key = `readme-rescue:${accept}:${path}`;
  const kept = fresh ? null : readKept(key);
  if (kept !== null) return kept;

  // Without "no-store", the browser can give the answer of one format to the other: the address is the same.
  const options = { headers: { Accept: accept }, cache: "no-store" };
  const answer = await fetch("https://api.github.com/" + path, options).catch(() => {
    throw new Error(t.offline);
  });
  if (answer.status === 404) throw Object.assign(new Error(t.missing), { missing: true });
  if (answer.status === 403 || answer.status === 429) throw new Error(limitText(answer.headers));
  if (!answer.ok) throw new Error(t.failed);
  const body = await answer.text();
  keep(key, body);
  return body;
}

// The images of GitHub's HTML.
function tags(html) {
  const images = new DOMParser().parseFromString(html, "text/html").querySelectorAll("img, source");
  return Array.from(images, (image) => ({
    source: image.localName === "source",
    original: image.dataset.canonicalSrc,
    shown: image.getAttribute("src") || image.getAttribute("srcset") || undefined,
  }));
}

export const { loadProfile, isUser, pictures, savedWorkflow } = reader({ api, tags, t });

const checkImage = (address) =>
  new Promise((done) => {
    const image = new Image();
    const start = performance.now();
    const finish = (state) => {
      clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      done(state);
    };
    const timer = setTimeout(() => finish("unsure"), TIMEOUT);
    image.onload = () => finish(isErrorSize(image.naturalWidth, image.naturalHeight) ? "error" : "works");
    // A page cannot read which error it was, but only a server that did not answer takes this long.
    image.onerror = () => finish(performance.now() - start < PROXY_WAIT ? "broken" : "late");
    image.referrerPolicy = "no-referrer";
    image.src = address;
  });

export const check = twice(checkImage);
