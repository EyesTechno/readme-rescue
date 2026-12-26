import { $, el, say } from "./dom.js";
import { NAMES, lang, setLang, t } from "./i18n.js";
import { cards, services } from "./list.js";
import { check, isUser, loadProfile, savedWorkflow } from "./profile.js";
import { own, steps } from "./steps.js";
import { today } from "../src/days.js";
import { example } from "../src/example.js";
import { findImages } from "../src/images.js";
import { cleanUser, isName } from "../src/profile.js";
import { examine, removals } from "../src/rescue.js";
import { asOwn, canBeOwn } from "../src/rewrite.js";

let turn = 0;

function preview(card, options, login) {
  const now = new Date(), svg = card.render(example(login, today(now)), options, { now });
  return el("img", { src: "data:image/svg+xml," + encodeURIComponent(svg), alt: t.alt(card.name) });
}

const pair = (picture) => el("div", { className: "pair" },
  el("figure", {}, el("b", { textContent: t.before }), el("div", { className: "gone", textContent: t.nothing })),
  el("figure", {}, el("b", { textContent: t.after }), picture, el("figcaption", { className: "soft", textContent: t.sample })));

function cardItem(one, owner, choose) {
  const host = new URL(one.url).hostname, layout = one.options.layout, notes = [];
  let picture = one.state === "broken" ? preview(one.card, one.options, one.user) : null, choice = null;
  if (one.state === "broken") {
    if (one.gone) notes.push(t.gone(one.gone, owner));
    else if (!one.service.site && one.user.toLowerCase() !== owner.toLowerCase()) notes.push(t.other(one.user));
    if (canBeOwn(one, owner)) choice = tick(t.useOwn(owner), (yes) => {
      const now = yes ? asOwn(one, owner) : one, next = preview(now.card, now.options, now.user);
      picture.replaceWith(next);
      picture = next;
      choose(one, now);
    });
    if (one.ignored.length) notes.push(t.ignored(one.ignored.join(", ")));
    if (one.card.layouts && layout && !one.card.layouts.includes(layout)) notes.push(t.layout(layout));
  } else notes.push(t.kept[one.state]);
  return el("li", {},
    el("header", {}, el("h2", { textContent: one.service.name }), el("span", { className: "state " + one.state, textContent: t.states[one.state] })),
    el("p", { className: "soft", textContent: host }),
    picture && pair(picture),
    ...notes.map((note) => el("p", { textContent: note })), choice);
}

const tick = (text, change, about) => el("label", { className: "tick" }, el("input", { type: "checkbox", ariaLabel: about ? `${text}: ${about}` : null, onchange: (event) => change(event.target.checked) }), text);

async function rescue(user) {
  const mine = ++turn;
  $("result").replaceChildren();
  $("intro").hidden = true;
  say(t.checking);
  try {
    const profile = await loadProfile(user), { owner, readme } = profile;
    if (mine !== turn) return;
    const seen = await examine(profile, { services, cards, check, isUser, progress: (done, all) => say(t.loading(done, all)), stopped: () => mine !== turn });
    if (!seen) return;
    const { found, broken, rest } = seen;

    const [before, saved] = await Promise.all([own(profile), broken.length ? savedWorkflow(profile) : null]);
    if (mine !== turn) return;

    say(!found.length ? (before ? (before.ok ? t.repaired(owner) : t.unfinished(owner)) : t.none(owner)) : broken.length ? t.found(owner, broken.length, found.length) : found.every((one) => one.state === "works") ? t.fine(owner, found.length) : t.found(owner, 0, found.length));
    // What the person chooses changes the steps.
    const chosen = new Map(broken.map((one) => [one, one])), out = new Map(), make = () => (broken.length || out.size ? steps(profile, [...chosen.values()], saved, [...out.values()].flat()) : el("section"));
    let repair = make();
    const update = () => { const next = make(); repair.replaceWith(next); repair = next; };
    const choose = (one, now) => { chosen.set(one, now); update(); };
    const all = findImages(readme);
    // Taking an image out is always a choice, because it can also be down only for a while.
    const other = (address) => {
      const pieces = removals(readme, address, all);
      return el("li", {}, address, pieces ? tick(t.remove, (yes) => { if (yes) out.set(address, pieces); else out.delete(address); update(); }, address) : null);
    };
    const order = { broken: 0, unsure: 1, works: 2 };
    $("result").append(...[
      broken.length ? el("p", {}, el("a", { className: "button main", href: "#repair", textContent: t.jump(broken.length), onclick: (event) => { event.preventDefault(); $("repair").scrollIntoView(); $("repair").focus({ preventScroll: true }); } })) : null,
      found.length ? el("ul", { className: "cards" }, ...[...found].sort((a, b) => order[a.state] - order[b.state]).map((one) => cardItem(one, owner, choose))) : null,
      before?.box,
      rest.length ? el("details", { open: !broken.length }, el("summary", { textContent: t.others(rest.length) }), el("p", { className: "soft", textContent: t.othersText }), el("ul", { className: "others" }, ...rest.map(other))) : null,
      repair,
    ].filter(Boolean));
    $("status").focus({ preventScroll: true });
  } catch (error) {
    if (mine === turn) say(error.message);
  }
}

function open(user, push) {
  $("user").value = user;
  if (!isName(user)) return say(t.invalid);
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
for (const id of ["lead", "foot", "go"]) $(id).textContent = t[id];
$("intro").append(pair(preview(cards.find((one) => one.id === "stats"), { show_icons: "true" }, "octocat")), el("p", { textContent: t.intro }));
$("user").placeholder = $("user").ariaLabel = t.user;
$("lang").ariaLabel = t.language;
$("lang").append(...Object.entries(NAMES).map(([value, textContent]) => el("option", { value, textContent, selected: value === lang })));
$("lang").addEventListener("change", (event) => setLang(event.target.value));
$("form").addEventListener("submit", (event) => { event.preventDefault(); open(cleanUser($("user").value), true); });
addEventListener("popstate", start);
start();
