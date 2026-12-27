// Finds the known cards in a README and puts the address of a new image in the place of the broken ones.
import { encodeSpaces } from "./address.js";
import { edit } from "./edit.js";
import { findImages, hideCode } from "./images.js";
import { LIVE } from "./live.js";

export const FOLDER = "profile-cards";

export const sameUser = (one, other) => one.toLowerCase() === other.toLowerCase();

// The options of the old address that the new card understands, and the names of the ones it does not. An option that
// the original did not read either is not one of them: nothing is lost without it.
function readOptions(service, card, url, owner) {
  const kept = new URLSearchParams();
  const ignored = new Set();
  const written = url.searchParams.get(service.user)?.trim();
  // Some people write "@octocat", and a name on GitHub never has "@".
  const user = service.site ? written : written?.replace(/^@/, "");
  if (user && !sameUser(user, owner)) kept.set("username", user);

  const isUnderstood = (name, value) =>
    card.options.includes(name) && (!value || card.accepts?.(name, value) !== false);
  for (const [name, value] of url.searchParams) {
    const isUsual = name === "locale" && value === "en";
    if (name === service.user || kept.has(name) || isUsual) continue;
    if (isUnderstood(name, value)) {
      if (value !== "") kept.set(name, value);
    } else if (card.options.includes(name) || service.lost?.includes(name)) {
      ignored.add(name);
    }
  }
  return { user, renamed: user !== written, kept, ignored: [...ignored] };
}

// The images of a README that come from a known service. "card" is undefined if there is nothing to replace it with.
export function findCards(readme, { services, cards, owner }) {
  return findImages(readme).flatMap((image) => {
    if (!URL.canParse(image.url)) return [];
    const url = new URL(image.url);
    // The servers read "example.com//api" as "example.com/api".
    url.pathname = url.pathname.replace(/^\/{2,}/, "/");
    const service = services.find((one) => one.matches(url));
    if (!service) return [];
    const card = cards.find((one) => one.id === service.card);
    const { user, renamed, kept, ignored } = readOptions(service, card, url, owner);
    if (!user) return [];
    const options = Object.fromEntries(kept);
    return [{ ...image, service, card, user, renamed, ignored, query: kept.toString(), options }];
  });
}

// Whether a card can have the numbers of the owner. Not one about a repository, because the owner has another list
// of them, nor with a name of another site.
export const canBeOwn = ({ user, service, card }, owner) =>
  !sameUser(user, owner) && !service.site && !card.options.includes("repo");

// The same card with the numbers of the owner.
export function asOwn(card, owner) {
  const { username, ...options } = card.options;
  const query = new URLSearchParams(card.query);
  query.delete("username");
  return { ...card, user: owner, options, query: query.toString(), renamed: true };
}

// The names of the pictures from here that a README already shows.
export function ownPictures(readme) {
  const pictures = hideCode(readme).matchAll(new RegExp(`${FOLDER}/([\\w.-]+\\.svg)`, "g"));
  return [...new Set(Array.from(pictures, ([, name]) => name))];
}

// GitHub shows an image with this ending only in light or only in dark mode, so it stays.
const modeOf = ({ url }) => /#gh-(?:dark|light)-mode-only$/.exec(url)?.[0] ?? "";

// "profile-cards/stats.svg", or "stats-2.svg" and so on if it is used.
function freeFile(id, used) {
  let file = `${FOLDER}/${id}.svg`;
  for (let n = 2; used.has(file); n++) file = `${FOLDER}/${id}-${n}.svg`;
  return file;
}

// Replaces those cards and nothing else. The same card used twice is one file.
// - "path" is the place of the README in the repository, and "taken" the files that cannot be used
// - "known" has the cards of a workflow written before, with their files
// - "others" has the pieces to change that are not cards
// Gives the new README, the lines that changed, the cards with their files, and the list for the workflow.
export function rewrite(readme, found, { path = "README.md", taken = [], known = new Map(), others = [] } = {}) {
  const files = new Map(known);
  const used = new Set([...taken, ...known.values()]);
  const list = new Set();
  const cards = found.map((one) => {
    const recipe = one.card.id + (one.query && "?" + one.query);
    if (!files.has(recipe)) files.set(recipe, freeFile(one.card.id, used));
    const file = files.get(recipe);
    used.add(file);
    list.add(`${file}: ${recipe}`);
    return { ...one, file };
  });

  const toRoot = "../".repeat(path.split("/").length - 1);
  const edits = cards.map((one) => ({ start: one.start, end: one.end, text: toRoot + one.file + modeOf(one) }));
  return { ...edit(readme, [...edits, ...others]), cards, list: [...list] };
}

// A gradient with a colour in the place of its angle: "bg_color=00008b,4b0082,2e0854". The original did not turn it,
// but the new server only gives an error.
const NO_ANGLE = /([?&;]bg_color=)(?!\d+(?:,|%2C))[\da-f]+(?=(?:(?:,|%2C)[\da-f]+){2})/i;

// The address of a card in the server that is alive, and with its new user if it has one.
function liveAddress(address, { service, user, renamed }) {
  const moved = encodeSpaces(address)
    .replace(/^https?:\/\/[^/?#]+/i, () => "https://" + LIVE[service.id])
    .replace(NO_ANGLE, (all, name) => `${name}0`)
    // The new server of the activity graph has nothing at "/graph/".
    .replace(/^([^?#]+\/graph)\/(?=[?#])/, "$1");
  if (!renamed) return moved;
  return moved.replace(new RegExp(`([?&;]${service.user}=)[^&]*`), (all, before) => before + user);
}

// A card that already uses the server that is alive has nothing to change, but for its spaces.
const canMove = ({ service, url }) =>
  LIVE[service.id] && (LIVE[service.id] !== new URL(url).hostname || encodeSpaces(url) !== url);

// The other way: the same cards from another server. Only the server changes, the spaces that GitHub cannot read, and
// the user if it was asked for.
export function move(readme, found, others = []) {
  const cards = found.filter(canMove);
  const edits = cards.map((one) => {
    const { start, end } = one;
    return { start, end, text: liveAddress(readme.slice(start, end), one) };
  });
  return { ...edit(readme, [...edits, ...others]), cards };
}
