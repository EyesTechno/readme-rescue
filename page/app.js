import { findImages } from "../src/images.js";
import { byState, countBroken } from "../src/notes.js";
import { cleanUser, isName } from "../src/profile.js";
import { corrections, examine, removals } from "../src/rescue.js";
import { beforeAndAfter, cardItem, preview, tickBox } from "./card.js";
import { $, details, el, paragraph, say } from "./dom.js";
import { NAMES, lang, setLang, t } from "./i18n.js";
import { cards, services } from "./list.js";
import { check, isUser, loadProfile, savedWorkflow } from "./profile.js";
import { ownCards, steps } from "./steps.js";

// Each search has a number, so the answer of an old one is not shown over a new one.
let lastSearch = 0;

// "own" says if the cards from here have their pictures, or is null without any.
function summaryOf(seen, own, owner) {
  if (seen.found.length) return countBroken(seen, owner, t);
  if (!own) return t.none(owner);
  return own.isComplete ? t.repaired(owner) : t.unfinished(owner);
}

function jumpLink(count) {
  const link = el("a", { className: "button main", href: "#repair", textContent: t.jump(count) });
  link.onclick = (event) => {
    event.preventDefault();
    $("repair").scrollIntoView();
    $("repair").focus({ preventScroll: true });
  };
  return el("p", {}, link);
}

// The steps to repair the profile, with what the person has chosen until now.
function createRepair(profile, broken, saved) {
  const chosen = new Map(broken.map((card) => [card, card]));
  const others = new Map();
  const draw = () => {
    if (!broken.length && !others.size) return el("section");
    return steps(profile, [...chosen.values()], saved, [...others.values()].flat());
  };
  let element = draw();
  const update = () => {
    const next = draw();
    element.replaceWith(next);
    element = next;
  };
  return {
    element,
    choose(card, now) {
      chosen.set(card, now);
      update();
    },
    change(address, pieces) {
      others.set(address, pieces);
      update();
    },
    keep(address) {
      others.delete(address);
      update();
    },
  };
}

// The broken images that are not cards. Changing one is always a choice, because it can also be down only for a while.
// It is taken out only if nobody knows where it is now.
function otherImages(addresses, readme, repair, isOpen) {
  const images = findImages(readme);
  const items = addresses.map((address) => {
    const corrected = corrections(readme, address, images);
    const pieces = corrected ?? removals(readme, address, images);
    const onChange = (isChosen) => (isChosen ? repair.change(address, pieces) : repair.keep(address));
    return el("li", {}, address, pieces && tickBox(corrected ? t.correct : t.remove, onChange, address));
  });
  const box = details(
    t.others(addresses.length),
    paragraph(t.othersText, { className: "soft" }),
    el("ul", { className: "others" }, ...items),
  );
  box.open = isOpen;
  return box;
}

function showResult(profile, seen, own, saved) {
  const { owner, readme } = profile;
  const { found, broken, rest } = seen;
  const repair = createRepair(profile, broken, saved);
  const items = byState(found).map((card) => cardItem(card, owner, (now) => repair.choose(card, now)));
  const parts = [
    broken.length ? jumpLink(broken.length) : null,
    items.length ? el("ul", { className: "cards" }, ...items) : null,
    own?.box,
    rest.length ? otherImages(rest, readme, repair, !broken.length) : null,
    repair.element,
  ];
  $("result").append(...parts.filter(Boolean));
}

async function rescue(user) {
  const id = ++lastSearch;
  const isOld = () => id !== lastSearch;
  $("result").replaceChildren();
  $("intro").hidden = true;
  say(t.checking);
  try {
    const profile = await loadProfile(user);
    if (isOld()) return;
    const progress = (done, all) => say(t.loading(done, all));
    const seen = await examine(profile, { services, cards, check, isUser, progress, stopped: isOld });
    if (!seen) return;
    const [own, saved] = await Promise.all([ownCards(profile), seen.broken.length ? savedWorkflow(profile) : null]);
    if (isOld()) return;
    say(summaryOf(seen, own, profile.owner));
    showResult(profile, seen, own, saved);
    $("status").focus({ preventScroll: true });
  } catch (error) {
    if (!isOld()) say(error.message);
  }
}

function open(user, { isNew }) {
  $("user").value = user;
  if (!isName(user)) {
    say(t.invalid);
    return;
  }
  if (isNew) history.pushState(null, "", "?user=" + user);
  rescue(user);
}

// Shows what the address says, when the page opens and with the browser's back and forward buttons.
function start() {
  const user = new URLSearchParams(location.search).get("user");
  if (user) {
    open(user.trim(), { isNew: false });
    return;
  }
  lastSearch++;
  say("");
  $("result").replaceChildren();
  $("intro").hidden = false;
  $("user").focus();
}

function writeTexts() {
  document.documentElement.lang = lang;
  for (const id of ["lead", "foot", "go"]) $(id).textContent = t[id];
  $("user").placeholder = t.user;
  $("user").ariaLabel = t.user;
  $("lang").ariaLabel = t.language;
  for (const [value, name] of Object.entries(NAMES)) {
    $("lang").append(el("option", { value, textContent: name, selected: value === lang }));
  }
  const stats = cards.find(({ id }) => id === "stats");
  $("intro").append(beforeAndAfter(preview(stats, { show_icons: "true" }, "octocat")), paragraph(t.intro));
}

$("lang").addEventListener("change", () => setLang($("lang").value));
$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  open(cleanUser($("user").value), { isNew: true });
});
addEventListener("popstate", start);

writeTexts();
start();
