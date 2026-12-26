// What to do on GitHub to repair the profile.
import { download, el } from "./dom.js";
import { t } from "./i18n.js";
import { pictures } from "./profile.js";
import { FOLDER, move, ownPictures, rewrite } from "../src/rewrite.js";
import { PATH, addCards, readWorkflow, workflow } from "../src/workflow.js";

const link = (text, href, main) => el("a", { className: "button" + (main ? " main" : ""), href, target: "_blank", rel: "noopener", textContent: text });
const save = (text) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error("no clipboard")));

// Copies a text, and says if it could next to the button. With an address, the same click opens it.
function copying(text, name, href) {
  const said = el("p", { className: "answer", role: "status" });
  const copy = async () => {
    try { await save(text); said.textContent = `${t.copied}: ${name}`; } catch { said.textContent = t.blocked; }
    said.classList.toggle("works", said.textContent !== t.blocked);
  };
  const button = href ? link(t.copyEdit, href, true) : el("button", { type: "button", textContent: t.copy, ariaLabel: `${t.copy}: ${name}` });
  button.addEventListener("click", copy);
  return { button, said };
}
const row = (said, ...buttons) => [el("div", { className: "buttons" }, ...buttons), said];
const code = (text, name) => el("pre", { tabIndex: 0, role: "region", ariaLabel: name, textContent: text });

const mark = (tag, words, line) => el(tag, {}, el("span", { className: "hidden", textContent: words }), line.trim());
function difference(lines, name) {
  const box = el("pre", { className: "diff", tabIndex: 0, role: "region", ariaLabel: `${t.changes}: ${name}` });
  box.append(...lines);
  return box;
}
// Only the lines of the README that are different. One that is taken out has nothing after.
const changed = (changes) => changes.flatMap(({ before, after }) => {
  const [old, now] = [before, after].map((text) => text.split("\n").filter((line) => line.trim()));
  return [...old.filter((line) => !now.includes(line)).map((line) => mark("del", t.removed, line)), ...now.filter((line) => !old.includes(line)).map((line) => mark("ins", t.added, line))];
});
// The lines that only one of the two workflows has.
function added(before, after) {
  const [old, now] = [before.split("\n"), after.split("\n")], only = (lines, others) => lines.filter((line) => !others.includes(line));
  return [...only(old, now).map((line) => mark("del", t.removed, line)), ...only(now, old).map((line) => mark("ins", t.added, line))];
}

// Looks for the new pictures, so nobody changes the README before they are there.
function waiting(profile, list, open) {
  // A workflow changed by hand can have its pictures in other folders.
  const files = list.map((line) => line.slice(0, line.indexOf(":"))), cut = (file) => [file.slice(0, Math.max(0, file.lastIndexOf("/"))), file.slice(file.lastIndexOf("/") + 1)];
  const answer = el("p", { className: "answer", role: "status" }), look = el("button", { type: "button", textContent: t.look });
  let busy = false, opened = false, ready = false, last = 0;
  async function ask() {
    if (busy) return;
    busy = true;
    last = Date.now();
    answer.textContent = t.looking;
    try {
      const folders = new Map(await Promise.all([...new Set(files.map((file) => cut(file)[0]))].map(async (folder) => [folder, await pictures(profile, folder)])));
      const missing = files.map(cut).filter(([folder, name]) => !folders.get(folder).has(name)).map(([, name]) => name);
      ready = !missing.length;
      answer.textContent = ready ? t.ready : missing.length < files.length ? t.missingSome(missing.join(", ")) : t.notYet;
    } catch (error) { answer.textContent = error.message; }
    answer.classList.toggle("works", ready);
    busy = false;
  }
  look.addEventListener("click", ask);
  open?.addEventListener("click", () => { opened = true; });
  // Coming back from GitHub asks by itself, but not every time: there are 60 requests per hour.
  document.addEventListener("visibilitychange", function back() {
    if (!look.isConnected) return document.removeEventListener("visibilitychange", back);
    if (!document.hidden && opened && !ready && Date.now() - last > 20000) ask();
  });
  if (!open) ask();
  return { look, answer };
}

// The workflow can be new, one that this page wrote before, or one that somebody changed by hand.
function first(list, owner, now, known, links) {
  const say = (text) => el("p", { textContent: text }), title = el("h3", { textContent: t.one }), place = el("code", { textContent: PATH });
  const whole = (file) => el("details", {}, el("summary", { textContent: t.wholeWorkflow }), code(file, t.workflow));
  if (now === null) {
    const file = workflow(list, owner), { button, said } = copying(file, t.workflow), open = link(t.create, `${links.create}?filename=${encodeURIComponent(PATH)}&value=${encodeURIComponent(file)}`, true);
    return [[title, say(t.oneText), place, whole(file), ...row(said, open, button)], open];
  }
  const file = known ? addCards(now, list) : list.join("\n");
  if (file === now) return [[title, say(t.nothingNew)]];
  const { button, said } = copying(file, known ? t.workflow : t.lines, links.workflow);
  return [[title, say(known ? t.addText : t.byHand), place, ...(known ? [difference(added(now, file), t.workflow), whole(file)] : [code(file, t.lines)]), ...row(said, button)], button];
}

// For who wants the original design, or no workflow.
function quick({ readme }, broken, remove, href) {
  const { readme: result, cards, changes } = move(readme, broken, remove);
  if (!cards.length) return null;
  const { button, said } = copying(result, t.quickReadme, href);
  return el("details", {}, el("summary", { textContent: t.quick }), el("div", { className: "step" },
    el("p", { textContent: t.quickText }), cards.length < broken.length ? el("p", { textContent: t.quickLeft(broken.length - cards.length) }) : null,
    difference(changed(changes), t.quickReadme), el("details", {}, el("summary", { textContent: t.whole }), code(result, t.quickReadme)), ...row(said, button)));
}

// "now" is the text of the workflow in the repository, or null. "remove" has the pieces of the README to take out.
export function steps(profile, broken, now, remove) {
  const { readme, path, owner, repository, branch } = profile, home = `https://github.com/${owner}/${repository}`, place = branch.split("/").map(encodeURIComponent).join("/");
  const known = now === null ? null : readWorkflow(now)?.known, taken = ownPictures(readme).map((name) => `${FOLDER}/${name}`);
  const result = rewrite(readme, broken, { path, taken, known: known ?? undefined, remove });
  const edit = `${home}/edit/${place}/${encodeURI(path)}`, { button, said } = copying(result.readme, t.newReadme, edit);
  const section = (...kids) => el("section", {}, el("h2", { id: "repair", tabIndex: -1, textContent: t.steps }), el("p", { className: "soft", textContent: t.yours(owner) }), ...kids);
  const last = (title, text) => el("div", { className: "step" }, el("h3", { textContent: title }), el("p", { textContent: text }), difference(changed(result.changes), t.newReadme),
    el("details", {}, el("summary", { textContent: t.whole }), code(result.readme, t.newReadme)),
    ...row(said, button, el("button", { type: "button", textContent: t.download, onclick: () => download(result.readme, path.split("/").at(-1)) })));
  if (!broken.length) return section(last(t.change, t.removeText));
  const [one, open] = first(result.list, owner, now, known, { create: `${home}/new/${place}`, workflow: `${home}/edit/${place}/${PATH}` });
  const { look, answer } = waiting(profile, result.list, open);
  return section(
    el("div", { className: "step" }, ...one),
    el("div", { className: "step" }, el("h3", { textContent: t.two }), el("p", { textContent: t.twoText }), answer,
      el("div", { className: "buttons" }, look, runs(profile))),
    last("3. " + t.change, remove.length ? t.threeRemove : t.threeText),
    quick(profile, broken, remove, edit));
}

const runs = ({ owner, repository }) => link(t.runs, `https://github.com/${owner}/${repository}/actions/workflows/${PATH.split("/").at(-1)}`);

// The cards from here that the README already shows, and if their pictures are there.
export async function own(profile) {
  const names = ownPictures(profile.readme);
  if (!names.length) return null;
  const there = await pictures(profile), missing = names.filter((name) => !there.has(name));
  return { ok: !missing.length, box: el("div", { className: "step" }, el("p", { textContent: missing.length ? t.ownMissing(missing.join(", ")) : t.own(names.length) }), missing.length ? el("div", { className: "buttons" }, runs(profile)) : null) };
}
