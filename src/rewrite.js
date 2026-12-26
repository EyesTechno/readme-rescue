// Finds the known cards in a README and puts the address of a new image in the place of the broken ones.
import { findImages } from "./images.js";

export const FOLDER = "profile-cards";

// The options of the old address that the new card understands, and the ones it does not.
function options(service, card, url, owner) {
  const kept = new URLSearchParams(), ignored = [];
  const user = url.searchParams.get(service.user)?.trim();
  if (user && user.toLowerCase() !== owner.toLowerCase()) kept.set("username", user);
  for (const [name, value] of url.searchParams) {
    if (name === service.user || kept.has(name) || (name === "locale" && value === "en")) continue;
    if (card.options.includes(name) && (!value || card.accepts?.(name, value) !== false)) { if (value !== "") kept.set(name, value); }
    else if (!service.noEffect?.includes(name)) ignored.push(name);
  }
  return { user, kept, ignored: [...new Set(ignored)] };
}

// The images of a README that come from a known service. "card" is null if there is nothing to replace it with.
export function findCards(readme, { services, cards, owner }) {
  return findImages(readme).flatMap((image) => {
    let url;
    try { url = new URL(image.url); } catch { return []; }
    const service = services.find((one) => one.matches(url));
    if (!service) return [];
    const card = cards.find((one) => one.id === service.card), { user, kept, ignored } = options(service, card, url, owner);
    if (!user) return [];
    return [{ ...image, service, card, user, ignored, query: kept.toString(), options: Object.fromEntries(kept) }];
  });
}

// Replaces those cards and nothing else. The same card used twice is one file.
export function rewrite(readme, found, { path = "README.md", taken = [] } = {}) {
  const files = new Map(), used = new Set(taken), up = "../".repeat(path.split("/").length - 1);
  let result = "", from = 0;
  const cards = found.map((one) => {
    const recipe = one.card.id + (one.query && "?" + one.query);
    if (!files.has(recipe)) {
      let file = `${FOLDER}/${one.card.id}.svg`;
      for (let n = 2; used.has(file); n++) file = `${FOLDER}/${one.card.id}-${n}.svg`;
      used.add(file);
      files.set(recipe, file);
    }
    const file = files.get(recipe);
    result += readme.slice(from, one.start) + up + file;
    from = one.end;
    return { ...one, file };
  });
  return { readme: result + readme.slice(from), cards, list: [...files].map(([recipe, file]) => `${file}: ${recipe}`) };
}
