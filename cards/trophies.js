// The trophies and what each rank needs are those of github-profile-trophy, so nobody gets another rank.
// MIT, (c) 2020 ryo-ma. See THIRD-PARTY.md.
import { DAY } from "../src/days.js";
import { full, round, short } from "../src/numbers.js";
import { list, number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { frame, text } from "../src/svg.js";
import { owner, possessive } from "../src/words.js";
import * as themes from "../themes/trophies.js";

// From the best one. "?" is for a trophy that is not won yet.
const RANKS = ["SECRET", "SSS", "SS", "S", "AAA", "AA", "A", "B", "C", "?"];

// No option changes these colours, only the theme. The ranks have one for light and one for dark.
const roles = {
  background: { option: "" },
  border: { option: "", usual: "border" },
  title: { option: "", text: true },
  text: { option: "", usual: "muted", text: true },
  bar: { option: "", usual: "ring" },
  s: { option: "", usual: ["a87400", "ffd24a"] },
  a: { option: "", usual: ["5f6f86", "c3cfde"] },
  b: { option: "", usual: ["9c5a2b", "e0a070"] },
  c: { option: "", usual: ["6b6f76", "8f98a3"] },
  secret: { option: "", usual: ["8a2be2", "d59bff"] },
};

const SIZE = 110;
const BAR_WIDTH = 80;
const CUP =
  "M37 28h36v15q0 17-18 19-18-2-18-19zM37 32h-8q0 14 10 17M73 32h8q0 14-10 17M55 62v7M44 71h22";
const STAR = "M55 34l2.6 6 6.4.6-4.8 4.3 1.4 6.3L55 47.9l-5.6 3.3 1.4-6.3L46 40.6l6.4-.6z";
const CENTERED = { anchor: "middle" };
const BOLD = { bold: true, ...CENTERED };

// "titles" are the names that the option "title" takes, and "steps" what SSS, SS, S, AAA, AA, A, B and C need.
const TROPHIES = [
  {
    id: "Stars",
    titles: ["Star", "Stars"],
    steps: [2000, 700, 200, 100, 50, 30, 10, 1],
    measure: ({ stars }) => stars,
  },
  {
    id: "Commits",
    titles: ["Commit", "Commits"],
    steps: [4000, 2000, 1000, 500, 200, 100, 10, 1],
    measure: ({ user }) => user.commits + user.private,
  },
  {
    id: "Followers",
    titles: ["Follower", "Followers"],
    steps: [1000, 400, 200, 100, 50, 20, 10, 1],
    measure: ({ user }) => user.followers,
  },
  {
    id: "Issues",
    titles: ["Issue", "Issues"],
    steps: [1000, 500, 200, 100, 50, 20, 10, 1],
    measure: ({ user }) => user.issues,
  },
  {
    id: "PullRequest",
    label: "Pull requests",
    titles: ["PR", "PullRequest", "Pulls", "Puller"],
    steps: [1000, 500, 200, 100, 50, 20, 10, 1],
    measure: ({ user }) => user.pullRequests,
  },
  {
    id: "Repositories",
    titles: ["Repo", "Repository", "Repositories"],
    steps: [50, 45, 40, 35, 30, 20, 10, 1],
    measure: ({ repositories }) => repositories.length,
  },
  {
    id: "Reviews",
    titles: ["Review", "Reviews"],
    steps: [70, 57, 45, 30, 20, 8, 3, 1],
    measure: ({ user }) => user.reviews,
  },
  {
    id: "Experience",
    titles: ["Experience", "Duration", "Since"],
    steps: [70, 55, 40, 28, 18, 11, 6, 2],
    measure: ({ age }) => Math.floor(age / 100),
    describe: ({ age }) => `${short(age)} days`,
  },
];

// Only shown to who has them.
const SECRETS = [
  {
    id: "AllSuperRank",
    label: "All S",
    titles: ["AllSuperRank"],
    isWon: ({ hasAllS }) => hasAllS,
    describe: () => "Every rank is S",
  },
  {
    id: "MultiLanguage",
    label: "Languages",
    titles: ["MultipleLang", "MultiLanguage"],
    isWon: ({ languages }) => languages >= 10,
    describe: ({ languages }) => `${languages} languages`,
  },
  {
    id: "LongTimeUser",
    label: "Long time",
    titles: ["LongTimeUser"],
    isWon: ({ years }) => years >= 10,
    describe: ({ years }) => `${years} years`,
  },
  {
    id: "AncientUser",
    label: "Ancient",
    titles: ["AncientUser"],
    isWon: ({ since }) => since <= 2010,
    describe: () => "2010 or before",
  },
  {
    id: "OGUser",
    label: "Original",
    titles: ["OGUser"],
    isWon: ({ since }) => since <= 2008,
    describe: () => "Since 2008",
  },
  {
    id: "Joined2020",
    label: "Joined 2020",
    titles: ["Joined2020"],
    isWon: ({ since }) => since === 2020,
    describe: () => "Since 2020",
  },
  {
    id: "Organizations",
    label: "Teams",
    titles: ["Organizations", "Orgs", "Teams"],
    isWon: ({ user }) => user.organizations >= 3,
    describe: ({ user }) => `${user.organizations} teams`,
  },
];

// The numbers that the trophies look at. The account is as old as its oldest repository, if that came first.
function measureAccount({ user, repositories }, now) {
  const dates = [user, ...repositories].map(({ createdAt }) => Date.parse(createdAt));
  const start = dates.reduce((a, b) => Math.min(a, b));
  const names = repositories.flatMap((one) => one.languages.map((language) => language.name));
  return {
    user,
    repositories,
    stars: repositories.reduce((sum, one) => sum + one.stars, 0),
    age: Math.floor((now - start) / DAY),
    years: new Date(now - start).getUTCFullYear() - 1970,
    since: new Date(start).getUTCFullYear(),
    languages: new Set(names).size,
  };
}

// The rank of a trophy, and how much of the way to the next one is done, from 0 to 1.
function rankTrophy({ id, label = id, titles, steps, measure, describe }, account) {
  const score = measure(account);
  const place = steps.findIndex((step) => score >= step);
  const isWon = place >= 0;
  const low = isWon ? steps[place] : 0;
  const next = isWon ? steps[place - 1] : steps.at(-1);
  return {
    id,
    titles,
    label,
    rank: isWon ? RANKS[place + 1] : "?",
    score,
    detail: describe ? describe(account) : full(score),
    progress: next ? (score - low) / (next - low) : 1,
  };
}

export function trophies(data, now) {
  const account = measureAccount(data, now);
  const known = TROPHIES.map((trophy) => rankTrophy(trophy, account));
  const hasAllS = known.every(({ id, rank }) => id === "Experience" || rank.startsWith("S"));
  const all = { ...account, hasAllS };
  const secrets = SECRETS.filter(({ isWon }) => isWon(all)).map(({ id, titles, label, describe }) => ({
    id,
    titles,
    label,
    rank: "SECRET",
    detail: describe(all),
    progress: 1,
  }));
  return [...known, ...secrets].sort((a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank));
}

// "Stars,-Issues" keeps some and drops others.
function readChoice(text) {
  const names = list(text);
  return {
    kept: names.filter((name) => !name.startsWith("-")),
    dropped: names.filter((name) => name.startsWith("-")).map((name) => name.slice(1)),
  };
}

function choose(all, options) {
  const titles = readChoice(options.title);
  const ranks = readChoice(options.rank);
  const hasAny = (trophy, names) => trophy.titles.some((title) => names.includes(title));
  const isTitle = (one) => (!titles.kept.length || hasAny(one, titles.kept)) && !hasAny(one, titles.dropped);
  // With a rank to drop, the ones to keep do not count.
  const isRank = ({ rank }) => {
    if (ranks.dropped.length) return !ranks.dropped.includes(rank);
    return !ranks.kept.length || ranks.kept.includes(rank);
  };
  return all.filter((one) => isTitle(one) && isRank(one));
}

function roleOf(rank) {
  if (rank === "?") return "c";
  return rank === "SECRET" ? "secret" : rank[0].toLowerCase();
}

function drawBox(isFilled, isFramed) {
  const names = `${isFilled ? "back" : ""}${isFramed ? " border-line" : ""}`;
  const fill = isFilled ? "" : ' fill="none"';
  return `<rect class="${names}"${fill} x=".5" y=".5" width="${SIZE - 1}" height="${SIZE - 1}" rx="6"/>`;
}

function drawProgress(progress) {
  const bar = (wide) => `x="15" y="95" width="${round(wide)}" height="4" rx="2"/>`;
  const done = progress > 0 ? `<rect class="bar" ${bar(BAR_WIDTH * progress)}` : "";
  return `<rect class="bar" opacity=".2" ${bar(BAR_WIDTH)}${done}`;
}

function drawTrophy({ rank, label, detail, progress }, x, y, box) {
  const role = roleOf(rank);
  const inside =
    rank === "SECRET"
      ? `<path class="secret" d="${STAR}"/>`
      : text(role, 55, 49, rank.length > 2 ? 13 : 16, rank, BOLD);
  return `<g transform="translate(${round(x)} ${round(y)})">
${box}
${text("title", 55, 19, 13, label, BOLD)}
<g class="${role}-line" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="${CUP}"/></g>
${inside}
${text("text", 55, 87, 12, detail, CENTERED)}
${drawProgress(progress)}
</g>`;
}

const describeRank = (rank) => (rank === "SECRET" ? "secret" : `rank ${rank}`);

export default {
  id: "trophies",
  name: "Trophies",
  options: ["theme", "column", "row", "margin-w", "margin-h", "no-bg", "no-frame", "title", "rank"],
  needs: () => ["repositories"],

  render(data, options, { now }) {
    const chosen = choose(trophies(data, now), options);
    // A column of -1 puts them all in one row.
    const isOneRow = options.column === "-1";
    const columns = isOneRow ? Math.max(1, chosen.length) : Math.round(number(options.column, 8, 1, 50));
    const rows = Math.round(number(options.row, 3, 1, 50));
    const shown = chosen.slice(0, columns * rows);

    const gapX = number(options["margin-w"], 0, 0, 100);
    const gapY = number(options["margin-h"], 0, 0, 100);
    const isFilled = !yes(options["no-bg"]);
    const box = drawBox(isFilled, !yes(options["no-frame"]));
    const body = shown.map((trophy, i) => {
      const x = (i % columns) * (SIZE + gapX);
      const y = Math.floor(i / columns) * (SIZE + gapY);
      return drawTrophy(trophy, x, y, box);
    });
    if (!shown.length) body.push(text("text", 55, 58, 12, "No trophies", CENTERED));

    const across = Math.max(1, Math.min(columns, shown.length));
    const down = Math.max(1, Math.ceil(shown.length / columns));
    const said = shown.map(({ label, rank, detail }) => `${label}: ${describeRank(rank)}, ${detail}`);
    return frame({
      width: across * SIZE + (across - 1) * gapX,
      height: down * SIZE + (down - 1) * gapY,
      card: false,
      // Without a background, the texts have to be readable on GitHub in light and in dark.
      sets: palette(options, { themes, roles, clear: !isFilled }),
      body,
      title: `${possessive(owner(data.user))} trophies`,
      description: said.join(". ") || "No trophies",
    });
  },
};
