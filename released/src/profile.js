// Reads a profile on GitHub. The page and the MCP server share this, each with its own way to ask.
import { FOLDER } from "./rewrite.js";
import { PATH } from "./workflow.js";

const JSON_FORMAT = "application/vnd.github+json";
const HTML_FORMAT = "application/vnd.github.html";
const RAW_FORMAT = "application/vnd.github.raw+json";

// "octocat", "@octocat" or the address of a profile.
export const cleanUser = (text) =>
  text.trim().replace(/^@|^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+).*$/i, "$1");
export const isName = (user) => /^[a-z\d](?:[a-z\d_-]{0,38})$/i.test(user);

// The same address can be written in more than one way.
export function same(address) {
  const trimmed = address.trim();
  return URL.canParse(trimmed) ? new URL(trimmed).href.replace(/(%20|\s)+/g, "") : trimmed;
}

// GitHub shows other people's images through its own proxy. Asking there gives what visitors see, and the other
// servers never see this visitor.
const PROXY = "https://camo.githubusercontent.com/";
// The files of repositories and the pictures of issues are on GitHub already, so they have no proxy.
const HOSTED = /^https:\/\/(?:raw|user-images)\.githubusercontent\.com\//;

// "tags" are the images of GitHub's HTML: { source, original, shown }, with the address in the README and the one that
// visitors ask for. Gives a map from the first one to the second.
export function shownImages(tags) {
  const images = new Map();
  for (const { source, original, shown = "" } of tags) {
    // <source> has a list of addresses with sizes.
    const read = (address) => (source ? address.split(/\s/)[0] : address);
    if (original && shown.startsWith(PROXY)) images.set(same(read(original)), shown);
    if (HOSTED.test(shown)) images.set(same(read(shown)), read(shown));
  }
  return images;
}

// Undefined if it is not UTF-8. The mark at the start of some files is kept, so nothing else changes.
function decode(base64) {
  const bytes = Uint8Array.from(atob(base64.replace(/\s/g, "")), (letter) => letter.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

// "https://github.com/octocat/octocat/blob/main/docs/README.md". A branch can have "/" in its name, but the path is
// known.
function readPlace({ html_url: address, path }) {
  const withoutPath = address.slice(0, -encodeURI(path).length - 1);
  const [, owner, repository, branch] = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(withoutPath) || [];
  return { owner, repository, branch };
}

// - "api" gets a path, a format and if the answer has to be new, and gives the text. Its error has "missing" if there
//   is nothing there
// - "tags" finds the images in GitHub's HTML
// - "t" has the texts of the errors
export function reader({ api, tags, t }) {
  async function loadProfile(user) {
    const address = `repos/${user}/${user}/readme`;
    const [file, html] = await Promise.all([api(address, JSON_FORMAT).then(JSON.parse), api(address, HTML_FORMAT)]);
    const readme = decode(file.content);
    if (readme === undefined) throw new Error(t.encoding);

    // Whoever changed the name of the account but not the one of the repository has no README on the profile.
    const { owner, repository, branch } = readPlace(file);
    if (owner?.toLowerCase() !== repository?.toLowerCase()) throw new Error(t.missing);
    return { readme, path: file.path, owner, repository, branch, images: shownImages(tags(html)) };
  }

  // False only if GitHub says that there is no user with that name, or that it is an organization. The action cannot
  // draw either.
  async function isUser(user) {
    let body;
    try {
      body = await api(`users/${encodeURIComponent(user)}`, JSON_FORMAT);
    } catch (error) {
      return !error.missing;
    }
    return JSON.parse(body).type === "User";
  }

  // A file or a folder of the profile repository as it is now, or null if it is not there. Without a branch, it is
  // the main one.
  async function read({ owner, repository, branch }, path, format) {
    const query = branch ? `?ref=${encodeURIComponent(branch)}` : "";
    try {
      return await api(`repos/${owner}/${repository}/contents/${path}${query}`, format, true);
    } catch (error) {
      if (error.missing) return null;
      throw error;
    }
  }

  // The names of the pictures that the action has already saved.
  async function pictures(profile, folder = FOLDER) {
    const files = JSON.parse((await read(profile, folder, JSON_FORMAT)) ?? "[]");
    return new Set(files.map(({ name }) => name));
  }
  const savedWorkflow = (profile) => read(profile, PATH, RAW_FORMAT);
  return { loadProfile, isUser, pictures, savedWorkflow };
}

// GitHub's proxy waits this long for the server of an image, and then it gives an error. Many servers sleep until
// somebody asks: they are late once, and work the next time.
export const PROXY_WAIT = 4000;

// Asks twice before saying that an image is broken. "check" says "late" if the proxy did not wait more, and a server
// that is late twice is not broken: nobody knows. "error" is a picture that says that there was one.
export const twice =
  (check) =>
  async (address, wait = 1500) => {
    const first = await check(address);
    if (first === "works" || first === "unsure") return first;
    await new Promise((done) => setTimeout(done, wait));
    const second = await check(`${address}?again`);
    return second === "late" ? "unsure" : second;
  };
