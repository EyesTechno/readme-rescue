import { icon } from "../src/icons.js";
import { fit, width } from "../src/measure.js";
import { round, short } from "../src/numbers.js";
import { list, no, number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { rank } from "../src/rank.js";
import { MARGIN, boxOptions, hasTitle, iconRole, roles as shared, titleLine } from "../src/readme-stats-card.js";
import { frame, text } from "../src/svg.js";
import { owner, speaks, words } from "../src/words.js";
import * as themes from "../themes/readme-stats.js";

const roles = { ...shared, ...iconRole, ring: { option: "ring_color" } };

const RING_RADIUS = 40;
const RING_ROOM = 150;

const sum = (all, key) => all.reduce((total, one) => total + one[key], 0);

const yearOf = ({ commits_year: year }) => (/^\d{4}$/.test(year ?? "") ? Number(year) : 0);

// The commits of a year, of all of them or of the last twelve months, with the name of the row.
function countCommits({ user, years }, options, t) {
  const year = yearOf(options);
  if (year) {
    const commits = years.find((one) => one.year === year)?.commits ?? 0;
    return { commits, label: t("Commits in {year}", { year }) };
  }
  if (yes(options.include_all_commits)) return { commits: sum(years, "commits"), label: t("Total commits") };
  return { commits: user.commits, label: t("Commits, last year") };
}

function countStars({ repositories }, options) {
  const excluded = list(options.exclude_repo);
  const counted = repositories.filter((one) => !excluded.includes(one.name));
  return sum(counted, "stars");
}

const mergedShare = ({ merged, pullRequests }) => `${pullRequests ? round((merged / pullRequests) * 100) : 0}%`;

// The rows to show, in order. The ones with "isExtra" are only there when "show" asks for them.
function chooseRows(user, stars, { commits, label }, options, t) {
  const rows = [
    { id: "stars", icon: "star", label: t("Total stars"), value: stars },
    { id: "commits", icon: "commit", label, value: commits },
    { id: "prs", icon: "pullRequest", label: t("Pull requests"), value: user.pullRequests },
    { id: "prs_merged", icon: "merge", label: t("Merged pull requests"), value: user.merged, isExtra: true },
    { id: "prs_merged_percentage", icon: "merge", label: t("Merged"), value: mergedShare(user), isExtra: true },
    { id: "reviews", icon: "review", label: t("Reviews, last year"), value: user.reviews, isExtra: true },
    { id: "issues", icon: "issue", label: t("Issues"), value: user.issues },
    {
      id: "discussions_started",
      icon: "discussion",
      label: t("Discussions started"),
      value: user.discussions,
      isExtra: true,
    },
    {
      id: "discussions_answered",
      icon: "discussion",
      label: t("Discussions answered"),
      value: user.answers,
      isExtra: true,
    },
    { id: "contribs", icon: "repository", label: t("Contributed to, last year"), value: user.contributedTo },
  ];
  const extra = list(options.show);
  const hidden = list(options.hide);
  return rows.filter(({ id, isExtra }) => (!isExtra || extra.includes(id)) && !hidden.includes(id));
}

// Returns the function that writes a value. The percentages are already a text.
function valueWriter(options, t) {
  const precision = options.number_precision ?? "";
  const digits = /^[0-9]+$/.test(precision) ? Math.min(2, Number(precision)) : undefined;
  return (value) => {
    if (typeof value === "string") return t.point(value);
    return options.number_format === "long" ? t.full(value) : t.point(short(value, digits));
  };
}

function drawRow(row, y, { right, hasIcons, bold, write }) {
  const left = hasIcons ? 50 : MARGIN;
  const value = write(row.value);
  const room = right - left - width(value, 14, true) - 8;
  return (
    (hasIcons ? icon(row.icon, MARGIN, y - 12.5) : "") +
    text("text", left, y, 14, fit(row.label, 14, room, bold), { bold }) +
    text("text", right, y, 14, value, { bold: true, anchor: "end" })
  );
}

// "top" is the percentage inside of the ring, or null to show the level.
function drawRing(x, y, { percent, level, top }, t) {
  const around = 2 * Math.PI * RING_RADIUS;
  const circle = `<circle cx="${x}" cy="${y}" r="${RING_RADIUS}"`;
  const dashes = `${round((around * (100 - percent)) / 100)} ${round(around)}`;
  const ring =
    `<g fill="none" stroke-width="6" class="ring-line">${circle} opacity=".2"/>` +
    `${circle} stroke-linecap="round" stroke-dasharray="${dashes}" transform="rotate(-90 ${x} ${y})"/></g>`;
  if (top === null) return [ring, text("text", x, y + 9, 26, level, { bold: true, anchor: "middle" })];
  return [
    ring,
    text("text", x, y - 8, 12, t("Top"), { anchor: "middle" }),
    text("text", x, y + 13, 18, top, { bold: true, anchor: "middle" }),
  ];
}

// The size of the card and where its rows go: "first" is the height of the first one, and "line" is between two.
function measureCard(options, rowCount) {
  const hasRing = !yes(options.hide_rank);
  const titled = hasTitle(options);
  const [usualWidth, leastWidth] = hasRing ? [450, 340] : [320, 280];
  const wide = Math.round(number(options.card_width, usualWidth, leastWidth, 1200));
  const first = titled ? 66 : 36;
  const line = number(options.line_height, 25, 18, 60);
  const ringHeight = titled ? 150 : 120;
  const height = Math.round(Math.max(first + rowCount * line + 4, hasRing ? ringHeight : 0));
  return { hasRing, titled, wide, height, first, line };
}

// The numbers as a sentence, for those who do not see the picture.
const describeRow = ({ label, value }, t) => `${label}: ${typeof value === "string" ? t.point(value) : t.full(value)}`;

export default {
  id: "stats",
  name: "Stats",
  options: [
    "theme",
    "title_color",
    "text_color",
    "icon_color",
    "border_color",
    "ring_color",
    "bg_color",
    "hide_border",
    "hide_title",
    "custom_title",
    "hide_rank",
    "rank_icon",
    "hide",
    "show",
    "show_icons",
    "include_all_commits",
    "commits_year",
    "exclude_repo",
    "border_radius",
    "card_width",
    "line_height",
    "number_format",
    "number_precision",
    "text_bold",
    "locale",
  ],
  accepts(name, value) {
    // "github" was its logo in the ring, and that is not ours to draw.
    if (name === "rank_icon") return ["default", "percentile"].includes(value);
    return name !== "locale" || speaks(value);
  },
  needs: (options) =>
    yes(options.include_all_commits) || options.commits_year ? ["repositories", "years"] : ["repositories"],

  render(data, options) {
    const { user } = data;
    const t = words(options.locale);
    const stars = countStars(data, options);
    const counted = countCommits(data, options, t);
    const rows = chooseRows(user, stars, counted, options, t);

    const { level, top: percent } = rank(
      { ...user, commits: counted.commits, stars },
      yes(options.include_all_commits),
    );
    const isPercentile = options.rank_icon === "percentile";
    const top = isPercentile ? t.point(`${Math.max(0.1, percent).toFixed(1)}%`) : null;

    const { hasRing, titled, wide, height, first, line } = measureCard(options, rows.length);
    const title = options.custom_title || t("{name}'s GitHub stats", { name: owner(user) });
    const look = {
      right: wide - (hasRing ? RING_ROOM : MARGIN),
      hasIcons: yes(options.show_icons),
      bold: !no(options.text_bold),
      write: valueWriter(options, t),
    };
    const body = rows.map((row, i) => drawRow(row, first + i * line, look));
    if (titled) body.unshift(titleLine(title, wide));
    if (hasRing) body.push(...drawRing(wide - 72, height / 2 + (titled ? 10 : 0), { percent, level, top }, t));

    const said = rows.map((row) => describeRow(row, t));
    if (hasRing) said.push(t("Rank: {rank}", { rank: isPercentile ? `top ${top}` : level }));
    return frame({
      width: wide,
      height,
      title,
      lang: t.lang,
      sets: palette(options, { themes, roles }),
      body,
      description: said.join(". "),
      ...boxOptions(options),
    });
  },
};
