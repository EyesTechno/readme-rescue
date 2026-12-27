// What the tools of the MCP server do. Each one gets a session of github.js and its input.
import t from "../page/texts/en.js";
import { load } from "../src/load.js";
import { byState, cardNotes, countBroken } from "../src/notes.js";
import { cleanUser, isName } from "../src/profile.js";
import { changedLines, corrections, examine, plan, removals } from "../src/rescue.js";
import { asOwn, canBeOwn, move, ownPictures } from "../src/rewrite.js";
import { PATH } from "../src/workflow.js";

// The most characters of the texts that others wrote, and the most items in the lists without a limit of their own.
const LONGEST_ADDRESS = 2000;
const LONGEST_ERROR = 300;
const LONGEST_NAME = 100;
const LONGEST_LINE = 500;
const MOST_ITEMS = 40;

// The cards of the version that new workflows use, so nothing here is offered that the action cannot draw.
const cards = await load("released/cards");
const services = (await load("services")).filter((service) => cards.some(({ id }) => id === service.card));

const short = (text, most) => (text.length > most ? `${text.slice(0, most)}…` : text);
const cut = (list, limit) => ({ total: list.length, shown: list.slice(0, limit) });

// What is said of a card, as on the page.
function notesOf(one, owner) {
  if (one.state === "works") return [];
  if (one.state === "unsure") return [t.kept.unsure];
  const notes = [...(one.showsError ? [t.showsError] : []), ...cardNotes(one, owner, t)];
  return notes.map((note) => short(note, LONGEST_LINE));
}

const summaryOf = (seen, owner) =>
  seen.found.length
    ? countBroken(seen, owner, t)
    : `${owner} has no cards that readme-rescue knows, so there is nothing to repair.`;

// Reads the profile, or takes the README that was given, and looks at its images.
async function look(session, { username, readme }) {
  const user = cleanUser(username);
  if (!isName(user)) throw new Error('That is not a GitHub username. Write it like "octocat".');
  const profile = await (readme === undefined ? session.loadProfile(user) : session.loadText(user, readme));
  const seen = await examine(profile, { services, cards, check: session.check, isUser: session.isUser });
  return { profile, seen };
}

function describeCard(one, owner) {
  return {
    service: one.service.name,
    address: short(one.url, LONGEST_ADDRESS),
    state: one.state,
    about: short(one.user, LONGEST_NAME),
    new_card: one.state === "broken" ? one.card.id : null,
    notes: notesOf(one, owner),
  };
}

// An address that is cut cannot be given back to change its image.
function describeImage(address, readme) {
  const isWhole = address.length <= LONGEST_ADDRESS;
  return {
    address: short(address, LONGEST_ADDRESS),
    correctable: isWhole && corrections(readme, address) !== null,
    removable: isWhole && removals(readme, address) !== null,
  };
}

export async function checkReadme(session, input) {
  const { profile, seen } = await look(session, input);
  const { owner, readme } = profile;
  const own = ownPictures(readme);
  const saved = own.length ? await session.pictures(profile) : new Set();
  const missing = own.filter((name) => !saved.has(name));

  const isOnlyOwn = !seen.found.length && own.length > 0;
  const ownSummary = missing.length ? t.unfinished(owner) : t.repaired(owner);
  return {
    owner,
    summary: isOnlyOwn ? ownSummary : summaryOf(seen, owner),
    cards: cut(
      byState(seen.found).map((one) => describeCard(one, owner)),
      input.limit,
    ),
    other_broken_images: cut(
      seen.rest.map((address) => describeImage(address, readme)),
      input.limit,
    ),
    no_answer: [...seen.states.values()].filter((state) => state === "unsure").length,
    own_cards: { total: own.length, missing: missing.slice(0, input.limit) },
  };
}

// The pieces of the README to change, for the addresses that were asked for. "find" gives the ones of an address, or
// null, and "problem" says why there are none.
function piecesOf(addresses, seen, { find, problem }) {
  return [...new Set(addresses)].flatMap((address) => {
    const shown = short(address, LONGEST_ERROR);
    if (!seen.rest.includes(address)) {
      throw new Error(
        `This is not one of the other broken images now: ${shown}. ` +
          'Copy the address from "other_broken_images" of check_profile_readme.',
      );
    }
    const pieces = find(address);
    if (!pieces) throw new Error(`${problem}: ${shown}`);
    return pieces;
  });
}

// What was asked for the images that are not cards.
function otherPieces({ correct_images: corrected, remove_images: removed }, seen, readme) {
  const both = corrected.find((address) => removed.includes(address));
  if (both) {
    throw new Error(`An image can be corrected or removed, not both: ${short(both, LONGEST_ERROR)}`);
  }
  return [
    ...piecesOf(corrected, seen, {
      find: (address) => corrections(readme, address),
      problem: "No other address is known for this image",
    }),
    ...piecesOf(removed, seen, {
      find: (address) => removals(readme, address),
      problem: "This image cannot be taken out without touching something else, so the owner has to do it by hand",
    }),
  ];
}

const WORKFLOW_STEPS = {
  create: (place) =>
    `Create ${PATH} in ${place} with the content of "workflow". ` +
    "It draws the cards when it is committed, and once a day after that.",
  update: (place) =>
    `Replace ${PATH} in ${place} with the content of "workflow". It is the same one with the new cards.`,
  lines: (place) =>
    `${PATH} in ${place} is not as readme-rescue writes it. Add the lines in "workflow" to its list of cards.`,
};

function waitStep(list) {
  const files = list.map((line) => line.slice(0, line.indexOf(":"))).join(", ");
  return (
    `Wait until these pictures are in the repository, a minute or two: ${short(files, LONGEST_ADDRESS)}. ` +
    "Do not change the README before."
  );
}

// The two ways to repair. Each one gives the new README with its changes, the workflow, the steps before the README
// and what to know.
function repairWithServer({ readme }, broken, pieces) {
  const { cards: moved, ...result } = move(readme, broken, pieces);
  const left = broken.length - moved.length;
  const notes = [];
  if (moved.length) notes.push("These servers belong to other people. If they stop, the cards break again.");
  if (left) notes.push(t.quickLeft(left));
  return { result, workflow: null, steps: [], notes };
}

async function repairWithWorkflow(session, profile, place, broken, pieces) {
  const now = broken.length ? await session.savedWorkflow(profile) : null;
  const result = plan(profile, broken, now, pieces);
  if (!broken.length) return { result, workflow: null, steps: [], notes: [] };

  const { action, file, list } = result;
  const step = WORKFLOW_STEPS[action]?.(place);
  return {
    result,
    workflow: {
      path: PATH,
      action: action === "lines" ? "add_lines" : action,
      characters: file.length,
      content: action === "none" ? null : file,
    },
    steps: [...(step ? [step] : []), waitStep(list)],
    notes: [],
  };
}

// A text that is too long is not given, because a part of it would not be enough.
function limitContent(files, most) {
  const notes = [];
  const limited = files.map((file) => {
    if (!file?.content || file.content.length <= most) return file;
    notes.push(
      `A text has ${file.content.length} characters, more than "max_characters", so its content is not here. ` +
        "Ask again with a larger number: a part of it is not enough to replace the file.",
    );
    return { ...file, content: null };
  });
  return { limited, notes };
}

const describeChange = ({ removed, added }) => short(added === undefined ? `- ${removed}` : `+ ${added}`, LONGEST_LINE);

const describeReadme = (path, { readme, changes }) => ({
  path,
  characters: readme.length,
  content: readme,
  changes: cut(changedLines(changes).map(describeChange), MOST_ITEMS),
});

const readmeStep = (path, place) =>
  `Replace ${path} in ${place} with the content of "readme". ` +
  'Everything that is not in "changes" is the same, byte for byte.';

export async function repairReadme(session, input) {
  const { profile, seen } = await look(session, input);
  const { owner, readme, path, repository } = profile;
  const place = `github.com/${owner}/${repository}`;
  const isMine = (one) => input.use_own_numbers && canBeOwn(one, owner);
  const broken = seen.broken.map((one) => (isMine(one) ? asOwn(one, owner) : one));
  const pieces = otherPieces(input, seen, readme);

  const summary = summaryOf(seen, owner);
  const nothing = (notes) => ({ owner, summary, steps: [], workflow: null, readme: null, notes });
  if (!broken.length && !pieces.length) {
    const count = seen.rest.length;
    return nothing(count ? [`${t.others(count)} See them with check_profile_readme.`] : []);
  }

  const { result, workflow, steps, notes } =
    input.method === "other_server"
      ? repairWithServer(profile, broken, pieces)
      : await repairWithWorkflow(session, profile, place, broken, pieces);
  if (!result.changes.length) return nothing(notes);

  const files = [workflow, describeReadme(path, result)];
  const { limited, notes: limitNotes } = limitContent(files, input.max_characters);
  const cardsSaid = new Set(broken.flatMap((one) => notesOf(one, owner)));
  const allNotes = [t.yours(owner), "Nothing has been changed on GitHub.", ...notes, ...limitNotes, ...cardsSaid];
  return {
    owner,
    summary,
    steps: [...steps, readmeStep(path, place)],
    workflow: limited[0],
    readme: limited[1],
    notes: allNotes.slice(0, MOST_ITEMS),
  };
}
