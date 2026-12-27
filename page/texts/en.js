export default {
  lead: "Find the broken cards on a GitHub profile and get the same README back with working ones.",
  user: "GitHub username",
  go: "Check the profile",
  language: "Language",
  intro:
    "The new cards are pictures in your own repository, drawn once a day by one GitHub Action. No login, no personal token, and no other server that can go away.",
  checking: "Reading the README…",
  loading: (done, all) => `Checking the images: ${done} of ${all}`,
  invalid: "Type a valid GitHub username.",
  missing: "There is no profile README for that user. It lives in a public repository with the same name as the user.",
  offline: "Could not reach GitHub. Check your connection.",
  limit: (time) => `GitHub's request limit was reached. Try again ${time ? `at ${time}` : "later"}.`,
  failed: "GitHub returned an error. Try again later.",
  encoding: "The README is not saved as UTF-8, so it cannot be changed safely.",
  none: (user) => `${user} has no cards that this page knows, so there is nothing to repair.`,
  fine: (user, n) =>
    `All good: ${n === 1 ? "the only known card" : `the ${n} known cards`} on ${user}'s profile can be seen.`,
  found: (user, broken, all) =>
    `${broken} of ${all} known card${all === 1 ? "" : "s"} on ${user}'s profile ${broken === 1 ? "is" : "are"} broken.`,
  states: { broken: "Broken", works: "Works", unsure: "No answer" },
  kept: {
    works: "It stays as it is.",
    unsure: "Its server is too slow or too busy to answer, so it stays as it is. Check again later.",
  },
  before: "Before",
  after: "After",
  nothing: "Visitors see no picture here.",
  showsError: "Visitors see an error here, not the card.",
  sample: "Example numbers. The action draws the real ones.",
  alt: (name) => `${name}, with example numbers`,
  ignored: (names) => `Not used by the new card: ${names}.`,
  other: (user) => `This card is about ${user}.`,
  useOwn: (user) => `Show the numbers of ${user} instead`,
  gone: (user, owner) => `There is no user called ${user} on GitHub now, so this card shows the numbers of ${owner}.`,
  jump: (n) => `Repair ${n === 1 ? "it" : "them"} in 3 steps`,
  layout: (name) => `The layout "${name}" is not available, so it is drawn as a list.`,
  others: (n) =>
    `${n} other image${n === 1 ? " is" : "s are"} broken too, but there is no card for ${n === 1 ? "it" : "them"} here.`,
  othersText: "They stay as they are, unless you choose to change them. Some can be down only for a while.",
  correct: "Use the address where it is now",
  remove: "Remove it from the README",
  steps: "Repair it",
  yours: (user) => `Only ${user} can do this, in their own repository.`,
  repaired: (user) => `All good: the cards on ${user}'s profile come from their own repository.`,
  unfinished: (user) => `The README of ${user} is changed, but some pictures are not there.`,
  own: (n) =>
    n === 1
      ? "1 card from here is already in this README, and its picture is there."
      : `${n} cards from here are already in this README, and their pictures are there.`,
  ownMissing: (names) =>
    `The README shows these pictures, but the workflow has not saved them: ${names}. The run says what went wrong.`,
  addText:
    'You already have this workflow. The button copies the new one and opens yours: select everything there, paste and press "Commit changes". Only this changes:',
  nothingNew: "The workflow in your repository already has these cards, so there is nothing to do here.",
  byHand:
    "There is already a file with this name, and it is not as this page writes it. Add these lines to its list of cards:",
  lines: "New lines",
  wholeWorkflow: "See the whole workflow",
  one: "1. Add the workflow",
  oneText:
    'The button opens GitHub with this file already written: press "Commit changes". It draws the cards then, and once a day after that.',
  create: "Create it on GitHub",
  two: "2. Wait for the pictures",
  twoText: "It takes a minute or two. Do not change the README before: it would have no pictures to show.",
  runs: "See the runs",
  look: "Are they ready?",
  looking: "Looking for the pictures…",
  ready: "The pictures are ready. Go to step 3.",
  notYet: "Not yet. Try again in a minute. If they do not come, the run says what went wrong.",
  missingSome: (names) => `Some are still missing: ${names}. If they do not come, the run says what went wrong.`,
  change: "Change the README",
  threeOthers:
    'The addresses of the broken cards change, and so do the images you chose.The button copies the new README and opens yours: select everything there, paste and press "Commit changes".',
  onlyOthers:
    'Only the images you chose change.The button copies the new README and opens yours: select everything there, paste and press "Commit changes".',
  threeText:
    'Only the addresses of the broken cards change. The button copies the new README and opens yours: select everything there, paste and press "Commit changes".',
  copyEdit: "Copy and open GitHub",
  quick: "Quicker, with the original design: change only the address",
  quickText:
    'These cards also work on other servers, with the same options. You change the README and that is all: no workflow. But they are still someone else\'s servers, and if they stop, your cards break again. The button copies the new README and opens yours: select everything there, paste and press "Commit changes".',
  quickReadme: "New README, only with other addresses",
  quickLeft: (n) =>
    n === 1
      ? "1 broken card has no other server, so it stays broken this way."
      : `${n} broken cards have no other server, so they stay broken this way.`,
  copy: "Copy",
  copied: "Copied",
  blocked: "This browser did not let the page copy. Open the whole text above, select it and copy it.",
  download: "Download",
  whole: "See the whole README",
  changes: "What changes",
  workflow: "Workflow file",
  newReadme: "New README",
  removed: "Before: ",
  added: "After: ",
  foot: "The page only reads public data from GitHub. There is no tracking. Not affiliated with GitHub or with the projects whose cards it replaces.",
};
