// The trophies and what each rank needs are those of github-profile-trophy, so nobody gets another rank. MIT, (c) 2020 ryo-ma. See THIRD-PARTY.md.
import { frame, full, list, number, owner, palette, possessive, round, short, text, yes } from "../src/svg.js";
import * as themes from "../themes/trophies.js";

const RANKS = ["SECRET", "SSS", "SS", "S", "AAA", "AA", "A", "B", "C", "?"];
const SIZE = 110;
const roles = {
  background: { option: "" }, border: { option: "", usual: "border" }, title: { option: "", text: true }, text: { option: "", usual: "muted", text: true }, bar: { option: "", usual: "ring" },
  s: { option: "", usual: ["a87400", "ffd24a"] }, a: { option: "", usual: ["5f6f86", "c3cfde"] }, b: { option: "", usual: ["9c5a2b", "e0a070"] }, c: { option: "", usual: ["6b6f76", "8f98a3"] }, secret: { option: "", usual: ["8a2be2", "d59bff"] },
};

// What is needed for SSS, SS, S, AAA, AA, A, B and C.
const TROPHIES = [
  ["Stars", ["Star", "Stars"], [2000, 700, 200, 100, 50, 30, 10, 1], (data) => data.stars],
  ["Commits", ["Commit", "Commits"], [4000, 2000, 1000, 500, 200, 100, 10, 1], ({ user }) => user.commits + user.private],
  ["Followers", ["Follower", "Followers"], [1000, 400, 200, 100, 50, 20, 10, 1], ({ user }) => user.followers],
  ["Issues", ["Issue", "Issues"], [1000, 500, 200, 100, 50, 20, 10, 1], ({ user }) => user.issues],
  ["PullRequest", ["PR", "PullRequest", "Pulls", "Puller"], [1000, 500, 200, 100, 50, 20, 10, 1], ({ user }) => user.pullRequests, "Pull requests"],
  ["Repositories", ["Repo", "Repository", "Repositories"], [50, 45, 40, 35, 30, 20, 10, 1], ({ repositories }) => repositories.length],
  ["Reviews", ["Review", "Reviews"], [70, 57, 45, 30, 20, 8, 3, 1], ({ user }) => user.reviews],
  ["Experience", ["Experience", "Duration", "Since"], [70, 55, 40, 28, 18, 11, 6, 2], (data) => Math.floor(data.age / 100), "Experience", (data) => `${short(data.age)} days`],
];
// Only shown to who has them.
const SECRETS = [
  ["AllSuperRank", ["AllSuperRank"], (data) => data.allS, "All S", () => "Every rank is S"],
  ["MultiLanguage", ["MultipleLang", "MultiLanguage"], (data) => data.languages >= 10, "Languages", (data) => `${data.languages} languages`],
  ["LongTimeUser", ["LongTimeUser"], (data) => data.years >= 10, "Long time", (data) => `${data.years} years`],
  ["AncientUser", ["AncientUser"], (data) => data.since <= 2010, "Ancient", () => "2010 or before"],
  ["OGUser", ["OGUser"], (data) => data.since <= 2008, "Original", () => "Since 2008"],
  ["Joined2020", ["Joined2020"], (data) => data.since === 2020, "Joined 2020", () => "Since 2020"],
  ["Organizations", ["Organizations", "Orgs", "Teams"], ({ user }) => user.organizations >= 3, "Teams", ({ user }) => `${user.organizations} teams`],
];

export function trophies({ user, repositories }, now) {
  const start = [user.createdAt, ...repositories.map((one) => one.createdAt)].map((date) => Date.parse(date)).reduce((a, b) => Math.min(a, b));
  const data = {
    user, repositories, stars: repositories.reduce((sum, one) => sum + one.stars, 0), age: Math.floor((now - start) / 86400000),
    years: new Date(now - start).getUTCFullYear() - 1970, since: new Date(start).getUTCFullYear(), languages: new Set(repositories.flatMap((one) => one.languages.map((language) => language.name))).size,
  };
  const known = TROPHIES.map(([id, titles, steps, measure, label = id, say]) => {
    const score = measure(data), place = steps.findIndex((step) => score >= step), rank = place < 0 ? "?" : RANKS[place + 1];
    const [low, next] = place < 0 ? [0, steps.at(-1)] : [steps[place], steps[place - 1]];
    return { id, titles, label, rank, score, detail: say ? say(data) : full(score), progress: next ? (score - low) / (next - low) : 1 };
  });
  data.allS = known.filter((one) => one.id !== "Experience").every((one) => one.rank.startsWith("S"));
  return [...known, ...SECRETS.filter(([, , has]) => has(data)).map(([id, titles, , label, say]) => ({ id, titles, label, rank: "SECRET", detail: say(data), progress: 1 }))]
    .sort((a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank));
}

function chosen(all, options) {
  const titles = list(options.title), ranks = list(options.rank), drop = (names) => names.filter((name) => name.startsWith("-")).map((name) => name.slice(1));
  const keep = titles.filter((name) => !name.startsWith("-"));
  return all.filter((one) => (!keep.length || one.titles.some((name) => keep.includes(name))) && !one.titles.some((name) => drop(titles).includes(name)))
    .filter((one) => !ranks.length || (drop(ranks).length ? !drop(ranks).includes(one.rank) : ranks.includes(one.rank)));
}

export default {
  id: "trophies",
  name: "Trophies",
  options: ["theme", "column", "row", "margin-w", "margin-h", "no-bg", "no-frame", "title", "rank"],
  needs: () => ["repositories"],

  render(data, options, { now }) {
    const wanted = chosen(trophies(data, now), options), columns = options.column === "-1" ? Math.max(1, wanted.length) : Math.round(number(options.column, 8, 1, 50)), rows = Math.round(number(options.row, 3, 1, 50));
    const shown = wanted.slice(0, columns * rows), [gapX, gapY] = [number(options["margin-w"], 0, 0, 100), number(options["margin-h"], 0, 0, 100)];
    const across = Math.max(1, Math.min(columns, shown.length)), down = Math.max(1, Math.ceil(shown.length / columns));
    const framed = !yes(options["no-frame"]), filled = !yes(options["no-bg"]);
    const body = shown.map((one, i) => {
      const role = one.rank === "?" ? "c" : one.rank === "SECRET" ? "secret" : one.rank[0].toLowerCase(), middle = { anchor: "middle" };
      return `<g transform="translate(${round((i % columns) * (SIZE + gapX))} ${round(Math.floor(i / columns) * (SIZE + gapY))})">
<rect class="${filled ? "back" : ""}${framed ? " border-line" : ""}"${filled ? "" : ' fill="none"'} x=".5" y=".5" width="109" height="109" rx="6"/>
${text("title", 55, 19, 13, one.label, { bold: true, ...middle })}
<g class="${role}-line" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M37 28h36v15q0 17-18 19-18-2-18-19zM37 32h-8q0 14 10 17M73 32h8q0 14-10 17M55 62v7M44 71h22"/></g>
${one.rank === "SECRET" ? `<path class="secret" d="M55 34l2.6 6 6.4.6-4.8 4.3 1.4 6.3L55 47.9l-5.6 3.3 1.4-6.3L46 40.6l6.4-.6z"/>` : text(role, 55, 49, one.rank.length > 2 ? 13 : 16, one.rank, { bold: true, ...middle })}
${text("text", 55, 87, 12, one.detail, middle)}
<rect class="bar" opacity=".2" x="15" y="95" width="80" height="4" rx="2"/>${one.progress > 0 ? `<rect class="bar" x="15" y="95" width="${round(80 * one.progress)}" height="4" rx="2"/>` : ""}
</g>`;
    });
    if (!shown.length) body.push(text("text", 55, 58, 12, "No trophies", { anchor: "middle" }));
    // Without a background, the texts have to be readable on GitHub in light and in dark.
    const sets = palette(options, { themes, roles, clear: !filled });
    return frame({
      width: across * SIZE + (across - 1) * gapX, height: down * SIZE + (down - 1) * gapY, card: false, sets, body: body.join("\n"),
      title: `${possessive(owner(data.user))} trophies`, description: shown.map((one) => `${one.label}: ${one.rank === "SECRET" ? "secret" : `rank ${one.rank}`}, ${one.detail}`).join(". ") || "No trophies",
    });
  },
};
