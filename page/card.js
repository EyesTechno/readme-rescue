// A card that was found in the README: its state, and how the new one looks.
import { today } from "../src/days.js";
import { example } from "../src/example.js";
import { cardNotes } from "../src/notes.js";
import { asOwn, canBeOwn } from "../src/rewrite.js";
import { el, paragraph } from "./dom.js";
import { t } from "./i18n.js";

// The picture of a new card, with example numbers.
export function preview(card, options, login) {
  const now = new Date();
  const svg = card.render(example(login, today(now)), options, { now });
  return el("img", { src: "data:image/svg+xml," + encodeURIComponent(svg), alt: t.alt(card.name) });
}

// What visitors see now, next to the new picture.
export function beforeAndAfter(picture, { showsError = false } = {}) {
  const nothing = el("div", { className: "gone", textContent: showsError ? t.showsError : t.nothing });
  const sample = el("figcaption", { className: "soft", textContent: t.sample });
  return el(
    "div",
    { className: "pair" },
    el("figure", {}, el("b", { textContent: t.before }), nothing),
    el("figure", {}, el("b", { textContent: t.after }), picture, sample),
  );
}

// "about" tells apart the boxes with the same text, for people who cannot see them.
export function tickBox(text, onChange, about) {
  const box = el("input", { type: "checkbox", ariaLabel: about ? `${text}: ${about}` : null });
  box.onchange = () => onChange(box.checked);
  return el("label", { className: "tick" }, box, text);
}

// The new picture and, for a card about somebody else, the choice to use the numbers of the owner.
function repairPart(found, owner, onChoose) {
  let picture = preview(found.card, found.options, found.user);
  const pair = beforeAndAfter(picture, found);
  if (!canBeOwn(found, owner)) return { pair, choice: null };

  const choice = tickBox(t.useOwn(owner), (isOwn) => {
    const chosen = isOwn ? asOwn(found, owner) : found;
    const next = preview(chosen.card, chosen.options, chosen.user);
    picture.replaceWith(next);
    picture = next;
    onChoose(chosen);
  });
  return { pair, choice };
}

export function cardItem(found, owner, onChoose) {
  const { state, service, url } = found;
  const isBroken = state === "broken";
  const { pair, choice } = isBroken ? repairPart(found, owner, onChoose) : { pair: null, choice: null };
  const notes = isBroken ? cardNotes(found, owner, t) : [t.kept[state]];
  return el(
    "li",
    {},
    el(
      "header",
      {},
      el("h2", { textContent: service.name }),
      el("span", { className: "state " + state, textContent: t.states[state] }),
    ),
    paragraph(new URL(url).hostname, { className: "soft" }),
    pair,
    ...notes.map((note) => paragraph(note)),
    choice,
  );
}
