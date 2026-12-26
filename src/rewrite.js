// Finds the known cards in a README and puts the address of a new image in the place of the broken ones.
import { findImages, hideCode } from "./images.js";
import { LIVE } from "./live.js";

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

// The same card with the numbers of the owner. Not for a card about one repository, because the owner has another list of them, nor with a name of another site.
export const canBeOwn = (one, owner) => one.user.toLowerCase() !== owner.toLowerCase() && !one.service.site && !one.card.options.includes("repo");
export function asOwn(one, owner) {
  const { username, ...options } = one.options, query = new URLSearchParams(one.query);
  query.delete("username");
  return { ...one, user: owner, options, query: query.toString(), renamed: true };
}

// The pictures from here that a README already shows.
export const ownPictures = (readme) => [...new Set(Array.from(hideCode(readme).matchAll(new RegExp(`${FOLDER}/([\\w.-]+\\.svg)`, "g")), (match) => match[1]))];

// Replaces those cards and nothing else. The same card used twice is one file. "known" has the cards of a workflow written before, with their files.
export function rewrite(readme, found, { path = "README.md", taken = [], known = new Map() } = {}) {
  const files = new Map(known), used = new Set([...taken, ...known.values()]), list = new Set(), up = "../".repeat(path.split("/").length - 1);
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
    list.add(`${file}: ${recipe}`);
    result += readme.slice(from, one.start) + up + file;
    from = one.end;
    return { ...one, file };
  });
  return { readme: result + readme.slice(from), cards, list: [...list] };
}

// The other way: the same cards from another server. Only the server changes, and the user if it was asked for. A card that already uses it is left alone.
export function move(readme, found) {
  let result = "", from = 0;
  const cards = found.filter((one) => LIVE[one.service.id] && LIVE[one.service.id] !== new URL(one.url).hostname);
  for (const one of cards) {
    const server = /^https?:\/\/[^/?#]+/i.exec(readme.slice(one.start, one.end))[0];
    let rest = readme.slice(one.start + server.length, one.end);
    if (one.renamed) rest = rest.replace(new RegExp(`([?&;]${one.service.user}=)[^&]*`), (all, before) => before + one.user);
    result += readme.slice(from, one.start) + "https://" + LIVE[one.service.id] + rest;
    from = one.end;
  }
  return { readme: result + readme.slice(from), cards };
}
