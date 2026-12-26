// GitHub for the browser tests, so they never touch the network or its request limit.
export const STATS = "https://github-readme-stats.vercel.app/api";
const STREAK = "https://streak-stats.demolab.com/?user=octocat";
const BADGE = "https://example.com/badge.svg";
const VISITS = "https://example.com/visits.svg";
const PICTURE = '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>';

export const README = [
  "# Hi 👋",
  "",
  `![Stats](${STATS}?username=octocat&show_icons=true&theme=dark&rank_icon=github)`,
  `<img src="${STATS}/top-langs/?username=hubot&amp;layout=spiral">`,
  `![Streak](${STREAK})`,
  `![Badge](${BADGE})`,
  `<!-- ![](${STATS}?username=octocat) -->`,
  "",
].join("\r\n");

// The README of each user, and the addresses of the images that GitHub shows in it.
const PROFILES = {
  octocat: {
    readme: README,
    images: [
      `${STATS}?username=octocat&show_icons=true&theme=dark&rank_icon=github`,
      `${STATS}/top-langs/?username=hubot&layout=spiral`,
      STREAK,
      BADGE,
    ],
  },
  fine: { readme: `![](${STREAK})`, images: [STREAK] },
  counter: { readme: `# Hi\n\n<p>\n  <img src="${VISITS}">\n  text\n</p>\n`, images: [VISITS] },
  // GitHub cuts the first address at its comma.
  picture: {
    readme:
      `<picture><source media="(prefers-color-scheme: dark)" srcset="${STATS}?username=picture&theme=dark&hide=issues,prs">` +
      `<img src="${STATS}?username=picture"></picture>`,
    images: [`${STATS}?username=picture&theme=dark&hide=issues`, `${STATS}?username=picture`],
  },
  newname: {
    readme: `![](${STATS}?username=oldname&theme=dark) ![](${STATS}?username=hubot)`,
    images: [`${STATS}?username=oldname&theme=dark`, `${STATS}?username=hubot`],
  },
  moved: { readme: "Hi", images: [], repository: "newer/moved" },
  repaired: { readme: "![](profile-cards/stats.svg)", images: [] },
  plain: { readme: "Hi", images: [] },
};

const PROXY = "https://camo.githubusercontent.com/";
const toHtml = (images) =>
  images
    .map((address) => {
      const proxy = PROXY + Buffer.from(address).toString("hex");
      return `<img src="${proxy}" data-canonical-src="${address.replaceAll("&", "&amp;")}">`;
    })
    .join("");

const missing = { status: 404, json: {} };

// What the API gives for a path. "repository" has what is in the one of the profile.
function answerApi(path, accept, repository) {
  const user = path.split("/")[2];
  const profile = PROFILES[user];
  if (user === "busy") return { status: 403, json: {}, headers: { "access-control-allow-origin": "*" } };
  if (path.startsWith("/users/")) return user === "oldname" ? missing : { json: { login: user, type: "User" } };
  if (!profile) return missing;
  if (path.endsWith("/contents/profile-cards")) {
    return repository.pictures ? { json: repository.pictures.map((name) => ({ name })) } : missing;
  }
  if (path.endsWith("/contents/img")) return { json: [{ name: "mine.svg" }] };
  if (path.endsWith("/profile-cards.yml")) {
    return repository.workflow ? { contentType: "text/plain", body: repository.workflow } : missing;
  }
  if (accept.includes("html")) return { contentType: "text/html", body: toHtml(profile.images) };
  return {
    json: {
      path: "README.md",
      html_url: `https://github.com/${profile.repository ?? `${user}/${user}`}/blob/main/README.md`,
      // GitHub breaks it in lines.
      content: Buffer.from(profile.readme).toString("base64").replace(/.{60}/g, "$&\n"),
    },
  };
}

function answerImage(path) {
  const address = Buffer.from(path.slice(1), "hex").toString();
  if (address === STREAK) return { contentType: "image/svg+xml", body: PICTURE };
  return { status: 502, contentType: "text/plain", body: "Error" };
}

// Answers for GitHub in a page. Gives what is in the repository of the profile, to change it: "pictures" are the names
// of the ones that the action has saved, and "workflow" its text. Both are null at first.
export async function fakeGitHub(page) {
  const repository = { pictures: null, workflow: null };
  const pathOf = (request) => new URL(request.url()).pathname;
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  await page.route("https://api.github.com/**", (route) => {
    const request = route.request();
    return route.fulfill(answerApi(pathOf(request), request.headers().accept, repository));
  });
  await page.route(PROXY + "**", (route) => route.fulfill(answerImage(pathOf(route.request()))));
  return repository;
}
