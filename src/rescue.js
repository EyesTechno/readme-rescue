// Says which images of a profile are broken, and what to change to repair it.
import { correctAddress } from "./address.js";
import { removal } from "./edit.js";
import { findImages } from "./images.js";
import { same } from "./profile.js";
import { canBeError } from "./readme-stats.js";
import { FOLDER, asOwn, canBeOwn, findCards, ownPictures, rewrite } from "./rewrite.js";
import { addCards, readWorkflow, workflow } from "./workflow.js";

const AT_ONCE = 6;

// The address of an image as GitHub asks for it.
const shown = ({ seen, url }) => same(seen ?? url);

// Checks every image, a few at the same time. Gives a map from each address to its state.
async function checkAll(images, { check, progress, stopped }) {
  const states = new Map();
  const waiting = [...images];
  let done = 0;
  const work = async () => {
    while (waiting.length) {
      const [address, shownAddress] = waiting.shift();
      states.set(address, await check(shownAddress));
      if (!stopped()) progress(++done, images.size);
    }
  };
  progress(0, images.size);
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  return states;
}

// The names that are not of a user any more.
async function findGone(names, isUser) {
  const answers = await Promise.all(names.map((name) => isUser(name)));
  return new Set(names.filter((name, i) => !answers[i]));
}

// What a card is now, when its image has that state. A picture with the size of an error can be another thing.
function stateOf(card, state) {
  if (state !== "error") return { state };
  return canBeError(card) ? { state: "broken", showsError: true } : { state: "works" };
}

// Looks at the images of a profile. "check" says if an address works, is broken, shows an error or gave no answer.
// "progress" is told each one, and if "stopped" says so, the answer is null.
export async function examine(
  { owner, readme, images },
  { services, cards, check, isUser, progress = () => {}, stopped = () => false },
) {
  const states = await checkAll(images, { check, progress, stopped });
  if (stopped()) return null;

  // Only what GitHub really shows as an image counts.
  const known = findCards(readme, { services, cards, owner })
    .filter((one) => one.card && images.has(shown(one)))
    .map((one) => ({ ...one, ...stateOf(one, states.get(shown(one))) }));

  // A card of an account that changed its name, or that is not there any more, cannot be drawn. It gets the numbers
  // of the owner.
  const isOfOther = (one) => one.state === "broken" && canBeOwn(one, owner);
  const others = new Set(known.filter(isOfOther).map(({ user }) => user));
  const gone = await findGone([...others], isUser);
  if (stopped()) return null;
  const found = known.map((one) =>
    isOfOther(one) && gone.has(one.user) ? { ...asOwn(one, owner), gone: one.user } : one,
  );

  const cardAddresses = new Set(found.map(shown));
  // The images are in the order of the README, and the states in the one of the answers.
  const brokenAddresses = [...images.keys()].filter((address) => states.get(address) === "broken");
  return {
    found,
    broken: found.filter(({ state }) => state === "broken"),
    rest: brokenAddresses.filter((address) => !cardAddresses.has(address)),
    states,
  };
}

// The pieces of a README to take out so the image of an address goes, or null if it cannot be done safely.
export function removals(readme, address, all = findImages(readme)) {
  const pieces = all.filter((one) => shown(one) === address).map((one) => removal(readme, one));
  return pieces.length && pieces.every(Boolean) ? pieces : null;
}

// The pieces of a README to change so an image comes from the address where it is now, or null if there is no other.
export function corrections(readme, address, all = findImages(readme)) {
  const pieces = all
    .filter((one) => shown(one) === address)
    .map(({ start, end }) => ({ start, end, text: correctAddress(readme.slice(start, end)) }));
  return pieces.length && pieces.every(({ text }) => text) ? pieces : null;
}

// The new README and what to do with the workflow. "now" is the text of the one in the repository, or null,
// and "others" has the pieces of the README to change that are not cards. "action" is one of these:
// - "create" or "update", with the whole workflow in "file"
// - "lines" if somebody changed it by hand, with only the new lines in "file"
// - "none"
export function plan({ readme, path, owner }, broken, now, others) {
  const known = now === null ? undefined : readWorkflow(now)?.known;
  const taken = ownPictures(readme).map((name) => `${FOLDER}/${name}`);
  const result = rewrite(readme, broken, { path, taken, known, others });

  if (!broken.length) return { ...result, action: "none", file: null };
  if (now === null) return { ...result, action: "create", file: workflow(result.list, owner) };
  if (!known) {
    const lines = result.list.join("\n");
    return { ...result, action: lines === now ? "none" : "lines", file: lines };
  }
  const file = addCards(now, result.list);
  return { ...result, action: file === now ? "none" : "update", file };
}

const filledLines = (text) => text.split("\n").filter((line) => line.trim());

// Only the lines of the README that are different. One that is taken out has nothing after.
export const changedLines = (changes) =>
  changes.flatMap(({ before, after }) => {
    const old = filledLines(before);
    const now = filledLines(after);
    return [
      ...old.filter((line) => !now.includes(line)).map((line) => ({ removed: line })),
      ...now.filter((line) => !old.includes(line)).map((line) => ({ added: line })),
    ];
  });
