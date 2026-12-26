// What to do on GitHub to repair the profile.
import { download, el, say } from "./dom.js";
import { t } from "./i18n.js";
import { pictures } from "./profile.js";
import { FOLDER, rewrite } from "../src/rewrite.js";
import { PATH, workflow } from "../src/workflow.js";

function copyButton(text, name) {
  const button = el("button", { type: "button", textContent: t.copy, ariaLabel: `${t.copy}: ${name}` });
  button.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(text); say(t.copied + ": " + name); button.textContent = t.copied; } catch { say(t.blocked); }
    setTimeout(() => { button.textContent = t.copy; }, 2000);
  });
  return button;
}
const link = (text, href, main) => el("a", { className: "button" + (main ? " main" : ""), href, target: "_blank", rel: "noopener", textContent: text });
const code = (text, name) => el("pre", { tabIndex: 0, role: "region", ariaLabel: name, textContent: text });

// The lines of the README that are different. The new text has the same number of lines.
function difference(before, after) {
  const now = after.split("\n");
  const lines = before.split("\n").flatMap((line, i) => (line === now[i] ? [] : [el("del", {}, el("span", { className: "hidden", textContent: t.removed }), line.trim()), el("ins", {}, el("span", { className: "hidden", textContent: t.added }), now[i].trim())]));
  const box = el("pre", { className: "diff", tabIndex: 0, role: "region", ariaLabel: t.changes });
  box.append(...lines);
  return box;
}

// Looks for the new pictures, so nobody changes the README before they are there.
function waiting(profile, list, create) {
  const names = list.map((line) => line.slice(FOLDER.length + 1, line.indexOf(":")));
  const answer = el("p", { className: "answer", role: "status" }), look = el("button", { type: "button", textContent: t.look });
  let busy = false, created = false, ready = false, last = 0;
  async function ask() {
    if (busy) return;
    busy = true;
    last = Date.now();
    answer.textContent = t.looking;
    try {
      const there = await pictures(profile), missing = names.filter((name) => !there.has(name));
      ready = !missing.length;
      answer.textContent = ready ? t.ready : missing.length < names.length ? t.missingSome(missing.join(", ")) : t.notYet;
    } catch (error) { answer.textContent = error.message; }
    answer.classList.toggle("works", ready);
    busy = false;
  }
  look.addEventListener("click", ask);
  create.addEventListener("click", () => { created = true; });
  // Coming back from GitHub asks by itself, but not every time: there are 60 requests per hour.
  document.addEventListener("visibilitychange", function back() {
    if (!look.isConnected) return document.removeEventListener("visibilitychange", back);
    if (!document.hidden && created && !ready && Date.now() - last > 20000) ask();
  });
  return { look, answer, create };
}

export function steps(profile, broken) {
  const { readme, path, owner, repository, branch } = profile, home = `https://github.com/${owner}/${repository}`, place = branch.split("/").map(encodeURIComponent).join("/");
  const taken = [...new Set(readme.match(new RegExp(`${FOLDER}/[\\w.-]+\\.svg`, "g")))];
  const result = rewrite(readme, broken, { path, taken }), file = workflow(result.list, owner);
  const { look, answer, create } = waiting(profile, result.list, link(t.create, `${home}/new/${place}?filename=${encodeURIComponent(PATH)}&value=${encodeURIComponent(file)}`, true));
  return el("section", {},
    el("h2", { textContent: t.steps }), el("p", { className: "soft", textContent: t.yours(owner) }), taken.length ? el("p", { textContent: t.already }) : null,
    el("div", { className: "step" }, el("h3", { textContent: t.one }), el("p", { textContent: t.oneText }), el("code", { textContent: PATH }), code(file, t.workflow),
      el("div", { className: "buttons" }, copyButton(file, t.workflow), create)),
    el("div", { className: "step" }, el("h3", { textContent: t.two }), el("p", { textContent: t.twoText }), answer,
      el("div", { className: "buttons" }, look, link(t.runs, `${home}/actions/workflows/profile-cards.yml`))),
    el("div", { className: "step" }, el("h3", { textContent: t.three }), el("p", { textContent: t.threeText }), difference(readme, result.readme),
      el("details", {}, el("summary", { textContent: t.whole }), code(result.readme, t.newReadme)),
      el("div", { className: "buttons" }, copyButton(result.readme, t.newReadme), el("button", { type: "button", textContent: t.download, onclick: () => download(result.readme, path.split("/").at(-1)) }), link(t.edit, `${home}/edit/${place}/${encodeURI(path)}`, true))));
}
