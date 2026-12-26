import { $, el, say } from "./dom.js";
import { NAMES, lang, setLang, t } from "./i18n.js";
import { cards, services } from "./list.js";
import { check, isUser, loadProfile, same, savedWorkflow } from "./profile.js";
import { own, steps } from "./steps.js";
import { today } from "../src/days.js";
import { example } from "../src/example.js";
import { removal } from "../src/edit.js";
import { findImages } from "../src/images.js";
import { asOwn, canBeOwn, findCards } from "../src/rewrite.js";

let turn = 0;

const shown = (one) => same(one.seen ?? one.url);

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
    const profile = await loadProfile(user), { owner, readme, images } = profile;
    if (mine !== turn) return;
    // Only what GitHub really shows as an image counts.
    let found = findCards(readme, { services, cards, owner }).filter((one) => one.card && images.has(shown(one)));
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
    for (const one of found) one.state = states.get(shown(one));
    // A card of an account that changed its name, or that is not there any more, cannot be drawn. It gets the numbers of the owner.
    const others = [...new Set(found.filter((one) => one.state === "broken" && canBeOwn(one, owner)).map((one) => one.user))];
    const gone = new Set((await Promise.all(others.map(async (name) => (await isUser(name) ? [] : [name])))).flat());
    if (mine !== turn) return;
    found = found.map((one) => (one.state === "broken" && canBeOwn(one, owner) && gone.has(one.user) ? { ...asOwn(one, owner), gone: one.user } : one));
    const broken = found.filter((one) => one.state === "broken"), known = new Set(found.map(shown));
    const rest = [...states].filter(([address, state]) => state === "broken" && !known.has(address)).map(([address]) => address);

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
      const pieces = all.filter((one) => shown(one) === address).map((one) => removal(readme, one));
      return el("li", {}, address, pieces.length && pieces.every(Boolean) ? tick(t.remove, (yes) => { if (yes) out.set(address, pieces); else out.delete(address); update(); }, address) : null);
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
for (const id of ["lead", "foot", "go"]) $(id).textContent = t[id];
$("intro").append(pair(preview(cards.find((one) => one.id === "stats"), { show_icons: "true" }, "octocat")), el("p", { textContent: t.intro }));
$("user").placeholder = $("user").ariaLabel = t.user;
$("lang").ariaLabel = t.language;
$("lang").append(...Object.entries(NAMES).map(([value, textContent]) => el("option", { value, textContent, selected: value === lang })));
$("lang").addEventListener("change", (event) => setLang(event.target.value));
$("form").addEventListener("submit", (event) => { event.preventDefault(); open($("user").value.trim().replace(/^@|^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+).*$/i, "$1"), true); });
addEventListener("popstate", start);
start();
