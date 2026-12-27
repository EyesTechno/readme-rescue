// Asks GitHub's public API, and the servers of its images, for the MCP server. It never writes anything there.
import t from "../page/texts/en.js";
import { reader, shownImages, twice } from "../src/profile.js";
import { isErrorSize } from "../src/readme-stats.js";

const API = "https://api.github.com/";
const TIMEOUT = 15000;
const KEPT = 5 * 60 * 1000;
const MOST_KEPT = 20;
const MOST_BYTES = 4e6;
// How far to look for the drawing in an SVG file.
const MOST_SVG = 1e6;
// Without a time, GitHub asks to wait for a minute at least.
const USUAL_WAIT = 60000;

// What a README can be, so a strange one cannot keep the server busy.
export const LONGEST = 200000;
export function tooLong(readme) {
  if (readme.length <= LONGEST) return;
  throw new Error(`The README has ${readme.length} characters, and this server reads ${LONGEST} at most.`);
}

// The text of an answer, or an error if it is larger than it should be.
async function readText(answer) {
  const parts = [];
  let size = 0;
  for await (const part of answer.body ?? []) {
    size += part.length;
    if (size > MOST_BYTES) throw new Error(`GitHub's answer is larger than ${MOST_BYTES} bytes, so it was not read.`);
    parts.push(part);
  }
  return Buffer.concat(parts).toString();
}

// GitHub writes its HTML always in the same way: double quotes, and only these entities inside them.
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
const readEntities = (text) => text.replace(/&(amp|lt|gt|quot|#39);/g, (all, name) => ENTITIES[name]);

// The images of GitHub's HTML, as { source, original, shown }.
export function tags(html) {
  return Array.from(html.matchAll(/<(img|source)\b((?:[^<>"]|"[^"]*")*)>/gi), ([, name, inside]) => {
    const attributes = new Map();
    for (const [, key, value] of inside.matchAll(/([\w-]+)="([^"]*)"/g)) {
      attributes.set(key.toLowerCase(), readEntities(value));
    }
    return {
      source: name.toLowerCase() === "source",
      original: attributes.get("data-canonical-src"),
      shown: attributes.get("src") || attributes.get("srcset"),
    };
  });
}

const SVG = /<svg(?:\s[^>]*)?>/;
// The names of the badges that only say that there is nothing to show. From shields.io, "404: badge not found",
// "downloads: not found" or "stars: retired badge", and the one of Go Report Card, which has closed. Not any "retired":
// a project can say that of itself.
const NO_BADGE = /\saria-label="(?:[^"]*: (?:[a-z ]+ )?not found|[^"]*: retired badge|go report: retired)"/;

// Whether the body of an image has something to draw, and if it is an error. It reads only what it needs.
async function readState(answer, isSvg) {
  let start = "";
  for await (const part of answer.body ?? []) {
    start += Buffer.from(part).toString("latin1");
    if (!isSvg || SVG.test(start) || start.length > MOST_SVG) break;
  }
  if (!isSvg) return start ? "works" : "broken";
  const [tag] = SVG.exec(start) ?? [];
  if (!tag || NO_BADGE.test(tag)) return "broken";
  const read = (name) => Number(new RegExp(`\\s${name}="([\\d.]+)`).exec(tag)?.[1]);
  return isErrorSize(read("width"), read("height")) ? "error" : "works";
}

// GitHub sends whoever asks for a file to the server that has it, and first to the new name of a repository. The files
// that people upload while they write are in its own storage at Amazon.
const GITHUB =
  /^https:\/\/(?:github\.com|[a-z-]+\.githubusercontent\.com|github-production-user-asset-\w+\.s3\.amazonaws\.com)\//;
const MOST_REDIRECTS = 4;

// The answer for an image, following GitHub but never to the server of somebody else.
async function askImage(address, signal) {
  let next = address;
  for (let redirects = 0; redirects <= MOST_REDIRECTS && GITHUB.test(next); redirects++) {
    const answer = await fetch(next, { headers: { Accept: "image/*" }, redirect: "manual", signal });
    const target = answer.headers.get("location");
    if (!target) return answer;
    await answer.body?.cancel();
    next = new URL(target, next).href;
  }
  throw new Error(`GitHub sends to ${next}`);
}

// What GitHub's proxy says when the server of an image has too many visits, or takes the proxy for a robot. The status
// of the proxy itself is 502, as for a server that is gone.
const BUSY = "Invalid upstream response (429)";

// The first piece of a body.
async function readStart(answer) {
  for await (const part of answer.body ?? []) return Buffer.from(part).toString();
  return "";
}

// The same as the image of a browser, as far as it can be known without drawing it.
async function checkImage(address, signal) {
  try {
    const answer = await askImage(address, AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]));
    if (answer.status === 429) return "unsure";
    if (answer.status === 504) return "late";
    const type = answer.headers.get("content-type") ?? "";
    // GitHub gives no type to its largest files.
    if (!type.startsWith("image/") && type !== "application/octet-stream") {
      return (await readStart(answer)).startsWith(BUSY) ? "unsure" : "broken";
    }
    return await readState(answer, type.startsWith("image/svg"));
  } catch {
    // No answer, or no network here: that does not say that visitors cannot see it.
    return "unsure";
  }
}

// When GitHub will answer again.
function retryTime(headers) {
  const wait = Number(headers.get("retry-after")) * 1000;
  if (wait > 0) return Date.now() + wait;
  const isSpent = headers.get("x-ratelimit-remaining") === "0";
  const reset = Number(headers.get("x-ratelimit-reset")) * 1000;
  return isSpent && reset > Date.now() ? reset : Date.now() + USUAL_WAIT;
}

// Answers are kept for 5 minutes, to save requests from GitHub's limit. The oldest one goes when there are too many.
function createCache() {
  const kept = new Map();
  return {
    get(key) {
      const hit = kept.get(key);
      return hit && Date.now() - hit.at < KEPT ? hit.text : undefined;
    },
    set(key, text) {
      kept.delete(key);
      kept.set(key, { at: Date.now(), text });
      if (kept.size > MOST_KEPT) kept.delete(kept.keys().next().value);
    },
  };
}

// In the functions below, "variable" is the name of the one with the token.

function limitError(until, { token, variable }) {
  const time = new Date(until).toISOString();
  const seconds = Math.ceil((until - Date.now()) / 1000);
  const advice = token
    ? ""
    : " Without a token, GitHub allows 60 requests per hour. " +
      `Whoever runs this server can set ${variable} to have more.`;
  return new Error(`${t.limit(time)} That is in ${seconds} seconds, and asking before does not help.${advice}`);
}

// Any other error.
function errorFor(status, variable) {
  if (status === 404) return Object.assign(new Error(t.missing), { missing: true });
  if (status === 401) {
    return new Error(`GitHub did not accept the token in ${variable}. Change it, or take it out to ask without one.`);
  }
  return new Error(`GitHub returned an error (${status}). Try again later.`);
}

// With "body", it is sent as JSON.
async function request(path, { token, accept, signal, body }) {
  const headers = { Accept: accept, "User-Agent": "readme-rescue" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  try {
    return await fetch(API + path, {
      headers,
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]),
      ...(body && { method: "POST", body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error(
      signal.aborted ? "The call was cancelled." : "Could not reach GitHub. Check the connection and try again.",
    );
  }
}

// Returns a function that asks for a path. After a limit nothing is asked until it ends.
function createClient(token, variable) {
  let limitedUntil = 0;
  return async function ask(path, accept, signal, body) {
    if (Date.now() < limitedUntil) throw limitError(limitedUntil, { token, variable });
    const answer = await request(path, { token, accept, signal, body });
    if (answer.ok) return readText(answer);
    await answer.body?.cancel();
    const isLimit = answer.status === 403 || answer.status === 429;
    if (!isLimit) throw errorFor(answer.status, variable);
    limitedUntil = retryTime(answer.headers);
    throw limitError(limitedUntil, { token, variable });
  };
}

// A README that is not on GitHub yet. GitHub draws it without saving it, and gives the addresses of its proxy.
async function drawText(ask, user, readme, signal) {
  const html = await ask("markdown", "text/html", signal, { mode: "gfm", text: readme });
  return {
    readme,
    path: "README.md",
    owner: user,
    repository: user,
    branch: null,
    images: shownImages(tags(html)),
  };
}

const isPrintable = (text) => /^[\x21-\x7e]*$/.test(text);

export function github({ token = "", variable }) {
  // The text of the error of a bad header would have the token in it.
  if (!isPrintable(token)) {
    throw new Error(`${variable} is not a token: it has spaces or other characters that no token has.`);
  }
  const ask = createClient(token, variable);
  const cache = createCache();

  // Everything that one call of a tool needs. "signal" says when to stop, and "enough" when the images took too long.
  return function session(signal, enough) {
    async function api(path, accept, fresh = false) {
      const key = `${accept} ${path}`;
      const kept = fresh ? undefined : cache.get(key);
      if (kept !== undefined) return kept;
      const text = await ask(path, accept, signal);
      cache.set(key, text);
      return text;
    }
    const profiles = reader({ api, tags, t });

    async function loadProfile(user) {
      const profile = await profiles.loadProfile(user);
      tooLong(profile.readme);
      return profile;
    }

    async function loadText(user, readme) {
      tooLong(readme);
      return drawText(ask, user, readme, signal);
    }

    return { ...profiles, loadProfile, loadText, check: twice((address) => checkImage(address, enough)) };
  };
}
