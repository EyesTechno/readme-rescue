import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { workflow } from "../src/workflow.js";

// GitHub is faked, so the tests never touch the network or its request limit.
const S = "https://github-readme-stats.vercel.app/api", STREAK = "https://streak-stats.demolab.com/?user=octocat";
const README = `# Hi 👋\r\n\r\n![Stats](${S}?username=octocat&show_icons=true&theme=dark&rank_icon=github)\r\n<img src="${S}/top-langs/?username=hubot&amp;layout=spiral">\r\n![Streak](${STREAK})\r\n![Badge](https://example.com/badge.svg)\r\n<!-- ![](${S}?username=octocat) -->\r\n`;
const OLD = workflow(["profile-cards/stats.svg: stats?show_icons=true&theme=dark"], "octocat");
const camo = (address) => "https://camo.githubusercontent.com/" + Buffer.from(address).toString("hex");
const image = (address) => `<img src="${camo(address)}" data-canonical-src="${address.replaceAll("&", "&amp;")}">`;
const PROFILES = {
  octocat: { readme: README, images: [`${S}?username=octocat&show_icons=true&theme=dark&rank_icon=github`, `${S}/top-langs/?username=hubot&layout=spiral`, STREAK, "https://example.com/badge.svg"] },
  fine: { readme: `![](${STREAK})`, images: [STREAK] },
  counter: { readme: "# Hi\n\n<p>\n  <img src=\"https://example.com/visits.svg\">\n  text\n</p>\n", images: ["https://example.com/visits.svg"] },
  picture: { readme: `<picture><source media="(prefers-color-scheme: dark)" srcset="${S}?username=picture&theme=dark&hide=issues,prs"><img src="${S}?username=picture"></picture>`, images: [`${S}?username=picture&theme=dark&hide=issues`, `${S}?username=picture`] },
  newname: { readme: `![](${S}?username=oldname&theme=dark) ![](${S}?username=hubot)`, images: [`${S}?username=oldname&theme=dark`, `${S}?username=hubot`] },
  moved: { readme: "Hi", images: [], repository: "newer/moved" },
  repaired: { readme: "![](profile-cards/stats.svg)", images: [] },
  plain: { readme: "Hi", images: [] },
};
const WORKS = '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>';

let saved, written; // the pictures that the action has saved, and the workflow

test.beforeEach(async ({ page }) => {
  saved = written = null;
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  await page.route("https://api.github.com/**", (route) => {
    const path = new URL(route.request().url()).pathname, user = path.split("/")[2], profile = PROFILES[user];
    if (user === "busy") return route.fulfill({ status: 403, json: {}, headers: { "access-control-allow-origin": "*" } });
    if (path.startsWith("/users/")) return user === "oldname" ? route.fulfill({ status: 404, json: {} }) : route.fulfill({ json: { login: user, type: "User" } });
    if (!profile) return route.fulfill({ status: 404, json: {} });
    if (path.endsWith("/contents/profile-cards")) return saved ? route.fulfill({ json: saved.map((name) => ({ name })) }) : route.fulfill({ status: 404, json: {} });
    if (path.endsWith("/contents/img")) return route.fulfill({ json: [{ name: "mine.svg" }] });
    if (path.endsWith("/profile-cards.yml")) return written ? route.fulfill({ contentType: "text/plain", body: written }) : route.fulfill({ status: 404, json: {} });
    if (route.request().headers().accept.includes("html")) return route.fulfill({ contentType: "text/html", body: profile.images.map(image).join("") });
    return route.fulfill({ json: { path: "README.md", html_url: `https://github.com/${profile.repository ?? `${user}/${user}`}/blob/main/README.md`, content: Buffer.from(profile.readme).toString("base64").replace(/.{60}/g, "$&\n") } });
  });
  await page.route("https://camo.githubusercontent.com/**", (route) => {
    const address = Buffer.from(new URL(route.request().url()).pathname.slice(1), "hex").toString();
    return address === STREAK ? route.fulfill({ contentType: "image/svg+xml", body: WORKS }) : route.fulfill({ status: 502, contentType: "text/plain", body: "Error" });
  });
});

const status = (page) => page.locator("#status");
const card = (page, name) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });

test("lists the broken cards of a typed user, with before and after", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("GitHub username").fill("@octocat");
  await page.getByRole("button", { name: "Check the profile" }).click();
  await expect(status(page)).toHaveText("2 of 3 known cards on octocat's profile are broken.");
  await expect(page).toHaveURL(/\?user=octocat$/);
  const stats = card(page, "GitHub Readme Stats");
  await expect(stats).toContainText("Broken");
  await expect(stats).toContainText("Not used by the new card: rank_icon.");
  await expect(stats.getByRole("img")).toHaveJSProperty("complete", true);
  expect(await stats.getByRole("img").evaluate((one) => one.naturalWidth)).toBeGreaterThan(300);
  const languages = card(page, "GitHub Readme Stats, languages");
  await expect(languages).toContainText("This card is about hubot.");
  await expect(languages).toContainText('The layout "spiral" is not available');
  await expect(card(page, "GitHub Readme Streak Stats")).toContainText("It stays as it is.");
  await expect(page.getByText("1 other image is broken too")).toBeVisible();
});

test("gives the workflow and the README, with only the broken addresses changed", async ({ page }) => {
  await page.goto("/?user=octocat");
  await page.getByText("See the whole workflow").click();
  const file = page.getByRole("region", { name: "Workflow file" });
  await expect(file).toContainText("profile-cards/stats.svg: stats?show_icons=true&theme=dark");
  await expect(file).toContainText("profile-cards/top-langs.svg: top-langs?username=hubot&layout=spiral");
  await expect(file).not.toContainText("streak");
  const link = new URL(await page.getByRole("link", { name: "Create it on GitHub" }).getAttribute("href"));
  expect(link.pathname).toBe("/octocat/octocat/new/main");
  expect(link.searchParams.get("value")).toBe(await file.textContent());
  expect(link.searchParams.get("filename")).toBe(".github/workflows/profile-cards.yml");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  const expected = README.replace(`${S}?username=octocat&show_icons=true&theme=dark&rank_icon=github`, "profile-cards/stats.svg").replace(`${S}/top-langs/?username=hubot&amp;layout=spiral`, "profile-cards/top-langs.svg");
  expect(await readFile(await download.path(), "utf8")).toBe(expected);
  await expect(page.getByRole("region", { name: "What changes: New README", exact: true }).locator("ins")).toHaveCount(2);
});

test("copies the README and opens GitHub with one key", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium lets a test read the clipboard");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?user=octocat");
  const [tab] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "Copy and open GitHub" }).first().press("Enter")]);
  await expect(page.getByText("Copied: New README")).toBeVisible();
  await tab.close();
  await page.bringToFront();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("![Stats](profile-cards/stats.svg)");
});

test("says when the pictures are ready", async ({ page }) => {
  await page.goto("/?user=octocat");
  const look = page.getByRole("button", { name: "Are they ready?" });
  await look.click();
  await expect(page.getByText("Not yet.")).toBeVisible();
  saved = ["stats.svg"];
  await look.click();
  await expect(page.getByText("Some are still missing: top-langs.svg.")).toBeVisible();
  saved.push("top-langs.svg");
  await look.click();
  await expect(page.getByText("The pictures are ready.")).toBeVisible();
});

test("looks for the pictures when the person comes back from GitHub", async ({ page }) => {
  await page.goto("/?user=octocat");
  const create = page.getByRole("link", { name: "Create it on GitHub" });
  await create.evaluate((one) => one.addEventListener("click", (event) => event.preventDefault()));
  const back = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await back();
  await expect(page.locator(".answer").nth(1)).toBeEmpty();
  saved = ["stats.svg", "top-langs.svg"];
  await create.click();
  await back();
  await expect(page.getByText("The pictures are ready.")).toBeVisible();
});

test("adds the new cards to the workflow that is already there", async ({ page }) => {
  written = OLD;
  await page.goto("/?user=octocat");
  const changes = page.getByRole("region", { name: "What changes: Workflow file" });
  await expect(changes.locator("ins")).toHaveText("After: profile-cards/top-langs.svg: top-langs?username=hubot&layout=spiral");
  await expect(changes.locator("del")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Create it on GitHub" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Copy and open GitHub" }).first()).toHaveAttribute("href", "https://github.com/octocat/octocat/edit/main/.github/workflows/profile-cards.yml");
});

test("goes on where the person left it", async ({ page }) => {
  written = OLD.trimEnd() + "\n            profile-cards/top-langs.svg: top-langs?username=hubot&layout=spiral\n";
  saved = ["stats.svg", "top-langs.svg"];
  await page.goto("/?user=octocat");
  await expect(page.getByText("already has these cards")).toBeVisible();
  await expect(page.getByText("The pictures are ready.")).toBeVisible();
});

test("finds the pictures of a workflow that saves them in another folder", async ({ page }) => {
  written = OLD.replace("profile-cards/stats.svg", "img/mine.svg");
  saved = ["top-langs.svg"];
  await page.goto("/?user=octocat");
  await page.getByRole("button", { name: "Are they ready?" }).click();
  await expect(page.getByText("The pictures are ready.")).toBeVisible();
});

test("does not change a workflow that it does not understand", async ({ page }) => {
  written = "on: push";
  await page.goto("/?user=octocat");
  await expect(page.getByRole("region", { name: "New lines" })).toHaveText("profile-cards/stats.svg: stats?show_icons=true&theme=dark\nprofile-cards/top-langs.svg: top-langs?username=hubot&layout=spiral");
});

test("knows a profile that is already repaired", async ({ page }) => {
  await page.goto("/?user=repaired");
  await expect(status(page)).toContainText("some pictures are not there");
  await expect(page.getByText("has not saved them: stats.svg")).toBeVisible();
  saved = ["stats.svg"];
  await page.reload();
  await expect(status(page)).toContainText("All good");
});

test("says it when the browser does not let it copy", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto("/?user=octocat");
  await page.getByRole("button", { name: "Copy: Workflow file" }).click();
  await expect(page.getByText("did not let the page copy")).toBeVisible();
});

test("offers to change only the server", async ({ page }) => {
  await page.goto("/?user=octocat");
  await page.getByText("Quicker, with the original design").click();
  const lines = page.getByRole("region", { name: "What changes: New README, only with other addresses" }).locator("ins");
  await expect(lines).toHaveCount(2);
  await expect(lines.first()).toContainText("https://github-stats-extended.vercel.app/api?username=octocat&show_icons=true&theme=dark&rank_icon=github");
});

test("can use the numbers of the owner in a card of somebody else", async ({ page }) => {
  await page.goto("/?user=octocat");
  await page.getByText("See the whole workflow").click();
  const file = page.getByRole("region", { name: "Workflow file" }), choice = page.getByLabel("Show the numbers of octocat instead");
  await expect(file).toContainText("username=hubot");
  await choice.press("Space");
  await expect(choice).toBeFocused();
  await page.getByText("See the whole workflow").click();
  await expect(file).toContainText("profile-cards/top-langs.svg: top-langs?layout=spiral");
  await choice.uncheck();
  await page.getByText("See the whole workflow").click();
  await expect(file).toContainText("username=hubot");
});

test("removes another broken image only if the person wants", async ({ page }) => {
  await page.goto("/?user=octocat");
  const changes = page.getByRole("region", { name: "What changes: New README", exact: true });
  await expect(changes).not.toContainText("badge.svg");
  await page.getByText("1 other image is broken too").click();
  const choice = page.getByLabel("Remove it from the README");
  await choice.check();
  await expect(changes.locator("del").filter({ hasText: "badge.svg" })).toHaveCount(1);
  await expect(changes.locator("ins")).toHaveCount(2);
  await choice.uncheck();
  await expect(changes).not.toContainText("badge.svg");
});

test("shows the numbers of the owner in a card of a name that is not there any more", async ({ page }) => {
  await page.goto("/?user=newname");
  await expect(page.getByText("There is no user called oldname on GitHub now, so this card shows the numbers of newname.")).toBeVisible();
  await expect(page.getByLabel("Show the numbers of newname instead")).toHaveCount(1);
  await page.getByText("See the whole workflow").click();
  const file = page.getByRole("region", { name: "Workflow file" });
  await expect(file).toContainText("profile-cards/stats.svg: stats?theme=dark\n");
  await expect(file).toContainText("profile-cards/stats-2.svg: stats?username=hubot");
});

test("does not repair a repository with the old name of the account, because no profile shows it", async ({ page }) => {
  await page.goto("/?user=moved");
  await expect(status(page)).toContainText("There is no profile README");
});

test("repairs both images of a picture, also with a comma in the address", async ({ page }) => {
  await page.goto("/?user=picture");
  await expect(status(page)).toHaveText("2 of 2 known cards on picture's profile are broken.");
  await expect(page.getByText("other image is broken too")).toHaveCount(0);
  await page.getByText("See the whole README").first().click();
  await expect(page.getByRole("region", { name: "New README", exact: true })).toHaveText('<picture><source media="(prefers-color-scheme: dark)" srcset="profile-cards/stats.svg"><img src="profile-cards/stats-2.svg"></picture>');
});

test("removes a broken image when there are no cards to repair", async ({ page }) => {
  await page.goto("/?user=counter");
  await expect(page.getByRole("heading", { name: "Repair it" })).toHaveCount(0);
  await page.getByLabel("Remove it from the README").check();
  await expect(page.getByRole("heading", { name: "Change the README" })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(await readFile(await download.path(), "utf8")).toBe("# Hi\n\n<p>\n  text\n</p>\n");
  await expect(page.getByRole("link", { name: "Create it on GitHub" })).toHaveCount(0);
});

test("goes to the steps", async ({ page }) => {
  await page.goto("/?user=octocat");
  await page.getByRole("link", { name: "Repair them in 3 steps" }).click();
  await expect(page.getByRole("heading", { name: "Repair it" })).toBeInViewport();
  await expect(page).toHaveURL(/\?user=octocat$/);
});

for (const typed of ["fine", " @fine ", "github.com/fine", "https://github.com/fine/fine", "http://www.github.com/fine?tab=repositories"]) test(`understands "${typed}"`, async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("GitHub username").fill(typed);
  await page.getByLabel("GitHub username").press("Enter");
  await expect(status(page)).toContainText("fine's profile");
});

for (const [user, text] of [["fine", "All good: the only known card on fine's profile can be seen."], ["plain", "plain has no cards that this page knows"], ["nobody", "There is no profile README"], ["busy", "GitHub's request limit was reached"], ["not a user", "Type a valid GitHub username."]]) {
  test(`says what happens with "${user}"`, async ({ page }) => {
    await page.goto("/?user=" + user);
    await expect(status(page)).toContainText(text);
    await expect(page.getByRole("link", { name: "Create it on GitHub" })).toHaveCount(0);
  });
}

test("goes back to the start", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("GitHub username").fill("fine");
  await page.getByLabel("GitHub username").press("Enter");
  await expect(status(page)).toContainText("All good");
  await page.goBack();
  await expect(status(page)).toBeEmpty();
  await expect(page.locator("#intro")).toBeVisible();
});

test("changes to Spanish and remembers it", async ({ page }) => {
  await page.goto("/?user=octocat");
  await page.getByLabel("Language").selectOption("es");
  await expect(status(page)).toHaveText("2 de 3 tarjetas conocidas del perfil de octocat están rotas.");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Revisar el perfil" })).toBeVisible();
});

test("only asks GitHub", async ({ page }) => {
  const hosts = new Set();
  page.on("request", (request) => { if (request.url().startsWith("http")) hosts.add(new URL(request.url()).hostname); });
  await page.goto("/?user=octocat");
  await expect(status(page)).toContainText("broken");
  expect([...hosts].sort()).toEqual(["api.github.com", "camo.githubusercontent.com", "localhost"]);
});

for (const language of ["fr", "it", "pt"]) test(`fits the screen in ${language}`, async ({ page }) => {
  await page.addInitScript((one) => localStorage.setItem("readme-rescue-lang", one), language);
  await page.goto("/?user=octocat");
  await expect(page.locator("#repair")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

for (const path of ["/", "/?user=octocat"]) test(`is accessible and fits the screen: ${path}`, async ({ page }) => {
  await page.goto(path);
  if (path !== "/") {
    await expect(status(page)).toContainText("broken");
    for (const more of await page.locator("summary").all()) await more.click();
  }
  expect((await new AxeBuilder({ page }).analyze()).violations.map((one) => `${one.id}: ${one.nodes.map((node) => node.html).join()}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
