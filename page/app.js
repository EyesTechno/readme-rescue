import { $, download, el } from "./dom.js";
import { NAMES, lang, setLang, t } from "./i18n.js";
import { cards, services } from "./list.js";
import { check, loadProfile, same } from "./profile.js";
import { today } from "../src/days.js";
import { example } from "../src/example.js";
import { FOLDER, findCards, rewrite } from "../src/rewrite.js";
import { PATH, workflow } from "../src/workflow.js";

const say = (text) => { $("status").textContent = text; };
let turn = 0;

function preview(card, options, login) {
  const now = new Date(), svg = card.render(example(login, today(now)), options, { now });
  return el("img", { src: "data:image/svg+xml," + encodeURIComponent(svg), alt: t.alt(card.name) });
}

function cardItem(one, owner) {
  const host = new URL(one.url).hostname, layout = one.options.layout, notes = [];
  if (one.state === "broken") {
    if (one.user.toLowerCase() !== owner.toLowerCase()) notes.push(t.other(one.user));
    if (one.ignored.length) notes.push(t.ignored(one.ignored.join(", ")));
    if (one.card.layouts && layout && !one.card.layouts.includes(layout)) notes.push(t.layout(layout));
  } else notes.push(t.kept[one.state]);
  return el("li", {},
    el("header", {}, el("h2", { textContent: one.service.name }), el("span", { className: "state " + one.state, textContent: t.states[one.state] })),
    el("p", { className: "soft", textContent: host }),
    one.state === "broken" ? el("div", { className: "pair" },
      el("figure", {}, el("b", { textContent: t.before }), el("div", { className: "gone", textContent: t.nothing })),
      el("figure", {}, el("b", { textContent: t.after }), preview(one.card, one.options, one.user), el("figcaption", { className: "soft", textContent: t.sample }))) : null,
    ...notes.map((note) => el("p", { textContent: note })));
}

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

function steps(profile, broken) {
  const { readme, path, owner, repository, branch } = profile, home = `https://github.com/${owner}/${repository}`, place = branch.split("/").map(encodeURIComponent).join("/");
  const taken = [...new Set(readme.match(new RegExp(`${FOLDER}/[\\w.-]+\\.svg`, "g")))];
  const result = rewrite(readme, broken, { path, taken }), file = workflow(result.list, owner);
  return el("section", {},
    el("h2", { textContent: t.steps }), el("p", { className: "soft", textContent: t.yours(owner) }), taken.length ? el("p", { textContent: t.already }) : null,
    el("div", { className: "step" }, el("h3", { textContent: t.one }), el("p", { textContent: t.oneText }), el("code", { textContent: PATH }), code(file, t.workflow),
      el("div", { className: "buttons" }, copyButton(file, t.workflow), link(t.create, `${home}/new/${place}?filename=${encodeURIComponent(PATH)}&value=${encodeURIComponent(file)}`, true))),
    el("div", { className: "step" }, el("h3", { textContent: t.two }), el("p", { textContent: t.twoText }), el("div", { className: "buttons" }, link(t.runs, `${home}/actions/workflows/profile-cards.yml`))),
    el("div", { className: "step" }, el("h3", { textContent: t.three }), el("p", { textContent: t.threeText }), difference(readme, result.readme),
      el("details", {}, el("summary", { textContent: t.whole }), code(result.readme, t.newReadme)),
      el("div", { className: "buttons" }, copyButton(result.readme, t.newReadme), el("button", { type: "button", textContent: t.download, onclick: () => download(result.readme, path.split("/").at(-1)) }), link(t.edit, `${home}/edit/${place}/${encodeURI(path)}`, true))));
}

async function rescue(user) {
  const mine = ++turn;
  $("result").replaceChildren();
  $("intro").hidden = true;
  say(t.checking);
  try {
    const profile = await loadProfile(user), { owner, readme, images } = profile;
    if (mine !== turn) return;
    // Only what GitHub really shows as an image counts.
    const found = findCards(readme, { services, cards, owner }).filter((one) => one.card && images.has(same(one.url)));
    const states = new Map(), list = [...images];
    let done = 0;
    say(t.loading(0, list.length));
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let one = list.shift(); one; one = list.shift()) {
        const [address, proxy] = one;
        states.set(address, await check(proxy));
        if (mine === turn) say(t.loading(++done, images.size));
      }
    }));
    if (mine !== turn) return;
    for (const one of found) one.state = states.get(same(one.url));
    const broken = found.filter((one) => one.state === "broken"), known = new Set(found.map((one) => same(one.url)));
    const others = [...states].filter(([address, state]) => state === "broken" && !known.has(address)).map(([address]) => address);

    say(!found.length ? t.none(owner) : broken.length ? t.found(owner, broken.length, found.length) : found.every((one) => one.state === "works") ? t.fine(owner, found.length) : t.found(owner, 0, found.length));
    const order = { broken: 0, unsure: 1, works: 2 };
    $("result").append(...[
      found.length ? el("ul", { className: "cards" }, ...[...found].sort((a, b) => order[a.state] - order[b.state]).map((one) => cardItem(one, owner))) : null,
      others.length ? el("details", {}, el("summary", { textContent: t.others(others.length) }), el("ul", {}, ...others.map((address) => el("li", { textContent: address })))) : null,
      broken.length ? steps(profile, broken) : null,
    ].filter(Boolean));
    $("status").focus({ preventScroll: true });
  } catch (error) {
    if (mine === turn) say(error.message);
  }
}

function open(user, push) {
  $("user").value = user;
  if (!/^[a-z\d](?:[a-z\d_-]{0,38})$/i.test(user)) return say(t.invalid);
  if (push) history.pushState(null, "", "?user=" + user);
  return rescue(user);
}
function start() {
  const user = new URLSearchParams(location.search).get("user");
  if (user) return open(user.trim(), false);
  turn++;
  say("");
  $("result").replaceChildren();
  $("intro").hidden = false;
  return $("user").focus();
}

document.documentElement.lang = lang;
for (const id of ["lead", "intro", "foot", "go"]) $(id).textContent = t[id];
$("user").placeholder = $("user").ariaLabel = t.user;
$("lang").ariaLabel = t.language;
$("lang").append(...Object.entries(NAMES).map(([value, textContent]) => el("option", { value, textContent, selected: value === lang })));
$("lang").addEventListener("change", (event) => setLang(event.target.value));
$("form").addEventListener("submit", (event) => { event.preventDefault(); open($("user").value.trim().replace(/^@|^https:\/\/github\.com\/|\/$/g, ""), true); });
addEventListener("popstate", start);
start();
