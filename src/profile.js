// Reads a profile on GitHub. The page and the MCP server share this, each with its own way to ask.
import { FOLDER } from "./rewrite.js";
import { PATH } from "./workflow.js";

// "octocat", "@octocat" or the address of a profile.
export const cleanUser = (text) => text.trim().replace(/^@|^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+).*$/i, "$1");
export const isName = (user) => /^[a-z\d](?:[a-z\d_-]{0,38})$/i.test(user);

export const same = (address) => { try { return new URL(address.trim()).href.replace(/(%20|\s)+/g, ""); } catch { return address.trim(); } };

// GitHub shows other people's images through its own proxy. Asking there gives what visitors see, and the other servers never see this visitor.
// "tags" are the images of GitHub's HTML: { source, original, proxy }.
export const proxied = (tags) => new Map(tags.filter(({ original, proxy }) => original && proxy?.startsWith("https://camo.githubusercontent.com/")).map(({ source, original, proxy }) => [same(source ? original.split(/\s/)[0] : original), proxy]));

// "api" gets a path, a format and if the answer has to be new, and gives the text. Its error has "missing" if there is nothing there.
// "tags" finds the images in GitHub's HTML, and "t" has the texts of the errors.
export function reader({ api, tags, t }) {
  async function loadProfile(user) {
    const path = `repos/${user}/${user}/readme`;
    const [file, html] = await Promise.all([api(path, "application/vnd.github+json").then(JSON.parse), api(path, "application/vnd.github.html")]);
    const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, "")), (letter) => letter.charCodeAt(0));
    let readme;
    try { readme = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { throw new Error(t.encoding); }
    const [, owner, repository, branch] = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(file.html_url.slice(0, -encodeURI(file.path).length - 1)) || [];

    // Whoever changed the name of the account but not the one of the repository has no README on the profile.
    if (owner?.toLowerCase() !== repository?.toLowerCase()) throw new Error(t.missing);
    return { readme, path: file.path, owner, repository, branch, images: proxied(tags(html)) };
  }

  // False only if GitHub says that there is no user with that name, or that it is an organization. The action cannot draw either.
  const isUser = (user) => api(`users/${encodeURIComponent(user)}`, "application/vnd.github+json").then((body) => JSON.parse(body).type === "User", (error) => !error.missing);

  // A file or a folder of the profile repository as it is now, or null if it is not there. Without a branch, it is the main one.
  const read = ({ owner, repository, branch }, path, accept) => api(`repos/${owner}/${repository}/contents/${path}${branch ? `?ref=${encodeURIComponent(branch)}` : ""}`, accept, true).catch((error) => { if (error.missing) return null; throw error; });

  // The names of the pictures that the action has already saved.
  const pictures = async (profile, folder = FOLDER) => new Set(JSON.parse(await read(profile, folder, "application/vnd.github+json") ?? "[]").map((file) => file.name));
  const savedWorkflow = (profile) => read(profile, PATH, "application/vnd.github.raw+json");
  return { loadProfile, isUser, pictures, savedWorkflow };
}

// Asks twice before saying that an image is broken.
export const twice = (tries) => async (address, wait = 1500) => {
  const first = await tries(address);
  if (first !== "broken") return first;
  await new Promise((done) => setTimeout(done, wait));
  return tries(`${address}?again`);
};
