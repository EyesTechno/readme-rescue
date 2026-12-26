// What is said of a card that was found, on the page and by the MCP server.
import { canBeOwn } from "./rewrite.js";

// What a person has to know about the new card. "t" has the texts.
export function cardNotes(found, owner, t) {
  const { gone, card, user, options, ignored } = found;
  const notes = [];
  if (gone) notes.push(t.gone(gone, owner));
  // A repository of somebody else is there on purpose, but numbers of somebody else can be left from a template.
  else if (canBeOwn(found, owner)) notes.push(t.other(user));
  if (ignored.length) notes.push(t.ignored(ignored.join(", ")));
  const { layout } = options;
  if (card.layouts && layout && !card.layouts.includes(layout)) notes.push(t.layout(layout));
  return notes;
}

const ORDER = ["broken", "unsure", "works"];

// The broken ones go first.
export const byState = (found) => found.toSorted((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));

// How many of the cards are broken. There is at least one card.
export function countBroken({ found, broken }, owner, t) {
  const allWork = found.every(({ state }) => state === "works");
  return allWork ? t.fine(owner, found.length) : t.found(owner, broken.length, found.length);
}
