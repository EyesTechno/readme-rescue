// Says which images of a profile are broken, and what to change to repair it.
import { removal } from "./edit.js";
import { findImages } from "./images.js";
import { asOwn, canBeOwn, findCards, ownPictures, rewrite, FOLDER } from "./rewrite.js";
import { same } from "./profile.js";
import { addCards, readWorkflow, workflow } from "./workflow.js";

const shown = (one) => same(one.seen ?? one.url);

// "check" says if an address works, is broken or gave no answer. "progress" is told each one, and if "stopped" says so, the answer is null.
export async function examine({ owner, readme, images }, { services, cards, check, isUser, progress = () => {}, stopped = () => false }) {
  // Only what GitHub really shows as an image counts.
  let found = findCards(readme, { services, cards, owner }).filter((one) => one.card && images.has(shown(one)));
  const states = new Map(), list = [...images];
  let done = 0;
  progress(0, list.length);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let one = list.shift(); one; one = list.shift()) {
      const [address, proxy] = one;
      states.set(address, await check(proxy));
      if (!stopped()) progress(++done, images.size);
    }
  }));
  if (stopped()) return null;
  for (const one of found) one.state = states.get(shown(one));
  // A card of an account that changed its name, or that is not there any more, cannot be drawn. It gets the numbers of the owner.
  const others = [...new Set(found.filter((one) => one.state === "broken" && canBeOwn(one, owner)).map((one) => one.user))];
  const gone = new Set((await Promise.all(others.map(async (name) => (await isUser(name) ? [] : [name])))).flat());
  if (stopped()) return null;
  found = found.map((one) => (one.state === "broken" && canBeOwn(one, owner) && gone.has(one.user) ? { ...asOwn(one, owner), gone: one.user } : one));
  const known = new Set(found.map(shown));
  return { found, broken: found.filter((one) => one.state === "broken"), rest: [...states].filter(([address, state]) => state === "broken" && !known.has(address)).map(([address]) => address), states };
}

// The pieces of a README to take out so the image of an address goes, or null if it cannot be done safely.
export function removals(readme, address, all = findImages(readme)) {
  const pieces = all.filter((one) => shown(one) === address).map((one) => removal(readme, one));
  return pieces.length && pieces.every(Boolean) ? pieces : null;
}

// The new README and what to do with the workflow. "now" is the text of the one in the repository, or null, and "remove" has the pieces of the README to take out.
// "action" is "create", "update", "lines" if somebody changed it by hand and only the new lines can be given, or "none".
export function plan({ readme, path, owner }, broken, now, remove) {
  const known = now === null ? null : readWorkflow(now)?.known, taken = ownPictures(readme).map((name) => `${FOLDER}/${name}`);
  const result = rewrite(readme, broken, { path, taken, known: known ?? undefined, remove });
  if (!broken.length) return { ...result, action: "none", file: null };
  if (now === null) return { ...result, action: "create", file: workflow(result.list, owner) };
  const file = known ? addCards(now, result.list) : result.list.join("\n");
  return { ...result, action: file === now ? "none" : known ? "update" : "lines", file };
}

// Only the lines of the README that are different. One that is taken out has nothing after.
export const changedLines = (changes) => changes.flatMap(({ before, after }) => {
  const [old, now] = [before, after].map((text) => text.split("\n").filter((line) => line.trim()));
  return [...old.filter((line) => !now.includes(line)).map((line) => ({ removed: line })), ...now.filter((line) => !old.includes(line)).map((line) => ({ added: line }))];
});
