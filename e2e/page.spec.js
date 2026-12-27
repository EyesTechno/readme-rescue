import { readFile } from "node:fs/promises";
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { workflow } from "../src/workflow.js";
import { FLASK, README, STATS, fakeGitHub } from "./fake-github.js";

const STATS_LINE = "profile-cards/stats.svg: stats?show_icons=true&theme=dark";
const LANGUAGES_LINE = "profile-cards/top-langs.svg: top-langs?username=hubot&layout=spiral";
const OLD = workflow([STATS_LINE], "octocat");

let repository; // what is in the repository of the profile

test.beforeEach(async ({ page }) => {
  repository = await fakeGitHub(page);
});

const status = (page) => page.locator("#status");
const region = (page, name) => page.getByRole("region", { name, exact: true });
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function download(page) {
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  return readFile(await (await waiting).path(), "utf8");
}
const card = (page, name) =>
  page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });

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
  const file = region(page, "Workflow file");
  await expect(file).toContainText(STATS_LINE);
  await expect(file).toContainText(LANGUAGES_LINE);
  await expect(file).not.toContainText("streak");
  const link = new URL(await page.getByRole("link", { name: "Create it on GitHub" }).getAttribute("href"));
  expect(link.pathname).toBe("/octocat/octocat/new/main");
  expect(link.searchParams.get("value")).toBe(await file.textContent());
  expect(link.searchParams.get("filename")).toBe(".github/workflows/profile-cards.yml");
  const stats = `${STATS}?username=octocat&show_icons=true&theme=dark&rank_icon=github`;
  const languages = `${STATS}/top-langs/?username=hubot&amp;layout=spiral`;
  const expected = README.replace(stats, "profile-cards/stats.svg").replace(languages, "profile-cards/top-langs.svg");
  expect(await download(page)).toBe(expected);
  await expect(region(page, "What changes: New README").locator("ins")).toHaveCount(2);
});

test("copies the README and opens GitHub with one key", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium lets a test read the clipboard");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?user=octocat");
  const popup = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Copy and open GitHub" }).first().press("Enter");
  const tab = await popup;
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
  repository.pictures = ["stats.svg"];
  await look.click();
  await expect(page.getByText("Some are still missing: top-langs.svg.")).toBeVisible();
  repository.pictures.push("top-langs.svg");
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
  repository.pictures = ["stats.svg", "top-langs.svg"];
  await create.click();
  await back();
  await expect(page.getByText("The pictures are ready.")).toBeVisible();
});

test("adds the new cards to the workflow that is already there", async ({ page }) => {
  repository.workflow = OLD;
  await page.goto("/?user=octocat");
  const changes = region(page, "What changes: Workflow file");
  await expect(changes.locator("ins")).toHaveText(`After: ${LANGUAGES_LINE}`);
  await expect(changes.locator("del")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Create it on GitHub" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Copy and open GitHub" }).first()).toHaveAttribute(
    "href",
    "https://github.com/octocat/octocat/edit/main/.github/workflows/profile-cards.yml",
  );
});

test("goes on where the person left it", async ({ page }) => {
  repository.workflow = `${OLD.trimEnd()}\n            ${LANGUAGES_LINE}\n`;
  repository.pictures = ["stats.svg", "top-langs.svg"];
  await page.goto("/?user=octocat");
  await expect(page.getByText("already has these cards")).toBeVisible();
  await expect(page.getByText("The pictures are ready.")).toBeVisible();
});

test("finds the pictures of a workflow that saves them in another folder", async ({ page }) => {
  repository.workflow = OLD.replace("profile-cards/stats.svg", "img/mine.svg");
  repository.pictures = ["top-langs.svg"];
  await page.goto("/?user=octocat");
  await page.getByRole("button", { name: "Are they ready?" }).click();
  await expect(page.getByText("The pictures are ready.")).toBeVisible();
});

test("does not change a workflow that it does not understand", async ({ page }) => {
  repository.workflow = "on: push";
  await page.goto("/?user=octocat");
  await expect(region(page, "New lines")).toHaveText(`${STATS_LINE}\n${LANGUAGES_LINE}`);
});

test("knows a profile that is already repaired", async ({ page }) => {
  await page.goto("/?user=repaired");
  await expect(status(page)).toContainText("some pictures are not there");
  await expect(page.getByText("has not saved them: stats.svg")).toBeVisible();
  repository.pictures = ["stats.svg"];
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
  const lines = region(page, "What changes: New README, only with other addresses").locator("ins");
  await expect(lines).toHaveCount(2);
  await expect(lines.first()).toContainText(
    "https://github-stats-extended.vercel.app/api?username=octocat&show_icons=true&theme=dark&rank_icon=github",
  );
});

test("can use the numbers of the owner in a card of somebody else", async ({ page }) => {
  await page.goto("/?user=octocat");
  await page.getByText("See the whole workflow").click();
  const file = region(page, "Workflow file");
  const choice = page.getByLabel("Show the numbers of octocat instead");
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
  const changes = region(page, "What changes: New README");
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
  await expect(
    page.getByText("There is no user called oldname on GitHub now, so this card shows the numbers of newname."),
  ).toBeVisible();
  await expect(page.getByLabel("Show the numbers of newname instead")).toHaveCount(1);
  await page.getByText("See the whole workflow").click();
  const file = region(page, "Workflow file");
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
  await expect(region(page, "New README")).toHaveText(
    '<picture><source media="(prefers-color-scheme: dark)" srcset="profile-cards/stats.svg">' +
      '<img src="profile-cards/stats-2.svg"></picture>',
  );
});

test("removes a broken image when there are no cards to repair", async ({ page }) => {
  await page.goto("/?user=counter");
  await expect(page.getByRole("heading", { name: "Repair it" })).toHaveCount(0);
  await page.getByLabel("Remove it from the README").check();
  await expect(page.getByRole("heading", { name: "Change the README" })).toBeVisible();
  expect(await download(page)).toBe("# Hi\n\n<p>\n  text\n</p>\n");
  await expect(page.getByRole("link", { name: "Create it on GitHub" })).toHaveCount(0);
});

test("offers the address where a broken image is now, in place of taking it out", async ({ page }) => {
  await page.goto("/?user=flask");
  await expect(page.getByLabel("Remove it from the README")).toHaveCount(0);
  await page.getByLabel("Use the address where it is now").check();
  await expect(page.getByText("Only the images you chose change.")).toBeVisible();
  const moved = FLASK.replaceAll("pocoo_flask", "palletsprojects_flask");
  expect(await download(page)).toBe(`# Hi\n\n![](${moved})\n`);
});

test("finds a broken image that is on GitHub", async ({ page }) => {
  await page.goto("/?user=snake");
  await expect(page.getByText("1 other image is broken too")).toBeVisible();
  await page.getByLabel("Remove it from the README").check();
  expect(await download(page)).toBe("# Hi\n\n");
});

test("finds a broken image that is a file of the repository", async ({ page }) => {
  await page.goto("/?user=files");
  await expect(page.getByText("1 other image is broken too")).toBeVisible();
  await page.getByLabel("Remove it from the README").check();
  expect(await download(page)).toBe('# Hi\n\n<img src="img/here.svg">\n\n');
});

test("goes to the steps", async ({ page }) => {
  await page.goto("/?user=octocat");
  await page.getByRole("link", { name: "Repair them in 3 steps" }).click();
  await expect(page.getByRole("heading", { name: "Repair it" })).toBeInViewport();
  await expect(page).toHaveURL(/\?user=octocat$/);
});

test("does not say that a card is broken if its server is only slow", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?user=asleep");
  await expect(status(page)).toContainText("All good");
  await page.goto("/?user=silent");
  await expect(card(page, "GitHub Readme Stats")).toContainText("Its server is too slow or too busy to answer");
  await expect(page.getByRole("link", { name: "Create it on GitHub" })).toHaveCount(0);
});

test("repairs a card that only shows an error, but not a short one of the same size", async ({ page }) => {
  await page.goto("/?user=failing");
  await expect(status(page)).toHaveText("1 of 2 known cards on failing's profile is broken.");
  await expect(page.getByText("Visitors see an error here, not the card.")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Create it on GitHub" })).toBeVisible();
});

const WAYS_TO_TYPE = [
  "fine",
  " @fine ",
  "github.com/fine",
  "https://github.com/fine/fine",
  "http://www.github.com/fine?tab=repositories",
];
for (const typed of WAYS_TO_TYPE) {
  test(`understands "${typed}"`, async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("GitHub username").fill(typed);
    await page.getByLabel("GitHub username").press("Enter");
    await expect(status(page)).toContainText("fine's profile");
  });
}

const ANSWERS = {
  fine: "All good: the only known card on fine's profile can be seen.",
  plain: "plain has no cards that this page knows",
  nobody: "There is no profile README",
  busy: "GitHub's request limit was reached",
  "not a user": "Type a valid GitHub username.",
};
for (const [user, text] of Object.entries(ANSWERS)) {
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
  page.on("request", (request) => {
    if (request.url().startsWith("http")) hosts.add(new URL(request.url()).hostname);
  });
  await page.goto("/?user=octocat");
  await expect(status(page)).toContainText("broken");
  expect([...hosts].sort()).toEqual(["api.github.com", "camo.githubusercontent.com", "localhost"]);
});

for (const language of ["fr", "it", "pt"]) {
  test(`fits the screen in ${language}`, async ({ page }) => {
    await page.addInitScript((one) => localStorage.setItem("readme-rescue-lang", one), language);
    await page.goto("/?user=octocat");
    await expect(page.locator("#repair")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

// What axe finds, short enough to read it in the log.
async function accessibilityProblems(page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join()}`);
}

for (const path of ["/", "/?user=octocat"]) {
  test(`is accessible and fits the screen: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path !== "/") {
      await expect(status(page)).toContainText("broken");
      for (const more of await page.locator("summary").all()) await more.click();
    }
    expect(await accessibilityProblems(page)).toEqual([]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}
