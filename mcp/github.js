// Asks GitHub's public API, and its image proxy, for the MCP server. It never writes anything there.
import { reader, proxied, twice } from "../src/profile.js";
import t from "../page/texts/en.js";

const API = "https://api.github.com/", KEPT = 300000, MOST = 4e6;
const failed = (text, more) => Object.assign(new Error(text), more);

// What a README can be, so a strange one cannot keep the server busy.
export const LONGEST = 200000;
export const tooLong = (readme) => { if (readme.length > LONGEST) throw failed(`The README has ${readme.length} characters, and this server reads ${LONGEST} at most.`); };

// The body of an answer, or an error if it is larger than it should be.
async function body(answer, most = MOST) {
  const parts = [];
  let size = 0;
  for await (const part of answer.body ?? []) {
    if ((size += part.length) > most) throw failed(`GitHub's answer is larger than ${most} bytes, so it was not read.`);
    parts.push(part);
  }
  return Buffer.concat(parts).toString();
}

// GitHub writes its HTML always in the same way: double quotes, and only these entities inside them.
const plain = (text) => text?.replace(/&(amp|lt|gt|quot|#39);/g, (all, name) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[name]);
export const tags = (html) => Array.from(html.matchAll(/<(img|source)\b((?:[^<>"]|"[^"]*")*)>/gi), ([, name, inside]) => {
  const all = new Map(Array.from(inside.matchAll(/([\w-]+)="([^"]*)"/g), ([, key, value]) => [key.toLowerCase(), plain(value)]));
  return { source: name.toLowerCase() === "source", original: all.get("data-canonical-src"), proxy: all.get("src") || all.get("srcset") };
});

// The same as the image of a browser, as far as it can be known without drawing it.
async function tries(address, signal) {
  try {
    const answer = await fetch(address, { headers: { Accept: "image/*" }, redirect: "error", signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
    if (answer.status === 429) return "unsure";
    const type = answer.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) { await answer.body?.cancel(); return "broken"; }
    let start = "";
    for await (const part of answer.body ?? []) {
      start += Buffer.from(part).toString("latin1");
      if (!type.startsWith("image/svg") || /<svg[\s>]/.test(start) || start.length > 1e6) break;
    }
    return start && (!type.startsWith("image/svg") || /<svg[\s>]/.test(start)) ? "works" : "broken";
  } catch { return "unsure"; } // No answer, or no network here: that does not say that visitors cannot see it.
}

export function github({ token = "", variable }) {
  // The text of the error of a bad header would have the token in it.
  if (/[^\x21-\x7e]/.test(token)) throw failed(`${variable} is not a token: it has spaces or other characters that no token has.`);
  const kept = new Map();
  let until = 0;

  const limited = (now) => failed(`${t.limit(new Date(until).toISOString())} That is in ${Math.ceil((until - now) / 1000)} seconds, and asking before does not help.${token ? "" : ` Without a token, GitHub allows 60 requests per hour. Whoever runs this server can set ${variable} to have more.`}`);

  async function ask(path, accept, signal, text) {
    if (Date.now() < until) throw limited(Date.now());
    let answer;
    try {
      answer = await fetch(API + path, {
        headers: { Accept: accept, "User-Agent": "readme-rescue", ...(token && { Authorization: `Bearer ${token}` }), ...(text !== undefined && { "Content-Type": "application/json" }) },
        signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]), ...(text !== undefined && { method: "POST", body: JSON.stringify({ mode: "gfm", text }) }),
      });
    } catch { throw failed(signal.aborted ? "The call was cancelled." : "Could not reach GitHub. Check the connection and try again."); }
    if (answer.ok) return body(answer);
    await answer.body?.cancel();
    if (answer.status === 404) throw failed(t.missing, { missing: true });
    if (answer.status === 401) throw failed(`GitHub did not accept the token in ${variable}. Change it, or take it out to ask without one.`);
    if (answer.status === 403 || answer.status === 429) {
      const wait = Number(answer.headers.get("retry-after")) * 1000, reset = answer.headers.get("x-ratelimit-remaining") === "0" ? Number(answer.headers.get("x-ratelimit-reset")) * 1000 : 0;
      // Without a time, GitHub asks to wait for a minute at least.
      until = wait > 0 ? Date.now() + wait : reset > Date.now() ? reset : Date.now() + 60000;
      throw limited(Date.now());
    }
    throw failed(`GitHub returned an error (${answer.status}). Try again later.`);
  }

  // Everything that one call of a tool needs. Without an answer when "signal" says to stop, or when "enough" says that the images took too long.
  return function session(signal, enough) {
    // Answers are kept for 5 minutes, to save requests from GitHub's limit.
    async function api(path, accept, fresh = false) {
      const key = `${accept} ${path}`, hit = kept.get(key);
      if (!fresh && hit && Date.now() - hit.at < KEPT) return hit.text;
      const text = await ask(path, accept, signal);
      kept.delete(key);
      kept.set(key, { at: Date.now(), text });
      if (kept.size > 20) kept.delete(kept.keys().next().value);
      return text;
    }
    const all = reader({ api, tags, t });
    return {
      ...all,
      async loadProfile(user) {
        const profile = await all.loadProfile(user);
        tooLong(profile.readme);
        return profile;
      },
      // A README that is not on GitHub yet. GitHub draws it without saving it, and gives the addresses of its proxy.
      async loadText(user, readme) {
        tooLong(readme);
        return { readme, path: "README.md", owner: user, repository: user, branch: null, images: proxied(tags(await ask("markdown", "text/html", signal, readme))) };
      },
      check: twice((address) => tries(address, enough)),
    };
  };
}
