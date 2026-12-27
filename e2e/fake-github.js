// GitHub for the browser tests, so they never touch the network or its request limit.
import { PROXY_WAIT } from "../src/profile.js";

export const STATS = "https://github-readme-stats.vercel.app/api";
const STREAK = "https://streak-stats.demolab.com/?user=octocat";
// The first one is late once and then answers, and the other one is always late.
const ASLEEP = "https://github-readme-stats-asleep.vercel.app/api";
const SILENT = "https://github-readme-stats-silent.vercel.app/api";
// Its server only gives the picture that says that something went wrong.
const FAILING = "https://github-readme-stats-failing.vercel.app/api";
const BADGE = "https://example.com/badge.svg";
const VISITS = "https://example.com/visits.svg";
// It is in another folder now.
export const FLASK = "https://www.vectorlogo.zone/logos/pocoo_flask/pocoo_flask-icon.svg";
// GitHub shows its own files without the proxy.
const SNAKE = "https://raw.githubusercontent.com/snake/snake/output/snake.svg";
// Two files of the repository, by their path.
const HERE = "img/here.svg";
const GONE = "./img/gone.svg";
const ERROR = '<svg xmlns="http://www.w3.org/2000/svg" width="576.5" height="120"/>';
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
  flask: { readme: `# Hi\n\n![](${FLASK})\n`, images: [FLASK] },
  snake: { readme: `# Hi\n\n![](${SNAKE})\n`, images: [SNAKE] },
  files: { readme: `# Hi\n\n<img src="${HERE}">\n\n![](${GONE})\n`, images: [HERE, GONE] },
  // GitHub cuts the first address at its comma.
  picture: {
    readme:
      '<picture><source media="(prefers-color-scheme: dark)" ' +
      `srcset="${STATS}?username=picture&theme=dark&hide=issues,prs">` +
      `<img src="${STATS}?username=picture"></picture>`,
    images: [`${STATS}?username=picture&theme=dark&hide=issues`, `${STATS}?username=picture`],
  },
  newname: {
    readme: `![](${STATS}?username=oldname&theme=dark) ![](${STATS}?username=hubot)`,
    images: [`${STATS}?username=oldname&theme=dark`, `${STATS}?username=hubot`],
  },
  asleep: { readme: `![](${ASLEEP}?username=asleep)`, images: [`${ASLEEP}?username=asleep`] },
  failing: {
    readme: `![](${FAILING}?username=failing) ![](${FAILING}?username=failing&hide_rank=true)`,
    images: [`${FAILING}?username=failing`, `${FAILING}?username=failing&hide_rank=true`],
  },
  silent: { readme: `![](${SILENT}?username=silent)`, images: [`${SILENT}?username=silent`] },
  moved: { readme: "Hi", images: [], repository: "newer/moved" },
  repaired: { readme: "![](profile-cards/stats.svg)", images: [] },
  plain: { readme: "Hi", images: [] },
};

const PROXY = "https://camo.githubusercontent.com/";
const toHtml = (images) =>
  images
    .map((address) => {
      if ([SNAKE, HERE, GONE].includes(address)) return `<img src="${address}">`;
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

async function answerImage(url, page) {
  const address = Buffer.from(url.pathname.slice(1), "hex").toString();
  const isLate = address.startsWith(SILENT) || (address.startsWith(ASLEEP) && !url.search);
  if (isLate) {
    // Only the clock of the page moves, so the test does not depend on how fast the computer is.
    await page.clock.fastForward(PROXY_WAIT);
    return { status: 504, contentType: "text/plain", body: "Error Fetching Resource" };
  }
  if (address.startsWith(FAILING)) return { contentType: "image/svg+xml", body: ERROR };
  if (address === STREAK || address.startsWith(ASLEEP)) return { contentType: "image/svg+xml", body: PICTURE };
  return { status: 502, contentType: "text/plain", body: "Error" };
}

// Answers for GitHub in a page. Gives what is in the repository of the profile, to change it: "pictures" are the names
// of the ones that the action has saved, and "workflow" its text. Both are null at first.
export async function fakeGitHub(page) {
  const repository = { pictures: null, workflow: null };
  const pathOf = (request) => new URL(request.url()).pathname;
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  await page.route(SNAKE + "*", (route) => route.fulfill(missing));
  await page.route("https://github.com/files/files/raw/main/img/**", (route) => {
    const isHere = pathOf(route.request()).endsWith(HERE);
    return route.fulfill(isHere ? { contentType: "image/svg+xml", body: PICTURE } : missing);
  });
  await page.route("https://api.github.com/**", (route) => {
    const request = route.request();
    return route.fulfill(answerApi(pathOf(request), request.headers().accept, repository));
  });
  await page.route(PROXY + "**", async (route) => {
    const answer = await answerImage(new URL(route.request().url()), page);
    await route.fulfill(answer);
  });
  return repository;
}
