import { icon } from "../src/icons.js";
import { fit, widest } from "../src/measure.js";
import { full, short } from "../src/numbers.js";
import { number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { MARGIN, boxOptions, hasTitle, iconRole, roles as shared, titleLine } from "../src/readme-stats-card.js";
import { frame, text } from "../src/svg.js";
import { owner, possessive } from "../src/words.js";
import * as themes from "../themes/readme-stats.js";

const roles = { ...shared, ...iconRole };

const WIDTH = 495;
const RIGHT = WIDTH - MARGIN;
const GAP = 16;
const MOST = 50;

const isAllYears = (options) => yes(options.combine_all_yearly_contributions);
const fullName = ({ owner, name }) => `${owner}/${name}`;

// Those with more stars go first, or those with more commits. The names decide the rest, so the order is always the
// same.
export function choose({ user, contributed }, options) {
  const [first, second] = options.order_by === "contributions" ? ["commits", "stars"] : ["stars", "commits"];
  const byNumbers = (a, b) => b[first] - a[first] || b[second] - a[second] || (fullName(a) < fullName(b) ? -1 : 1);
  const isOwn = (one) => one.owner.toLowerCase() === user.login.toLowerCase();
  // As in the original, the account's own repositories only count with all the years, and 0 is no limit.
  return contributed
    .filter((one) => isAllYears(options) || !isOwn(one))
    .sort(byNumbers)
    .slice(0, Math.round(number(options.limit, 10, 0, MOST)) || MOST);
}

const toRow = (one) => ({
  name: fullName(one),
  stars: short(one.stars),
  allStars: full(one.stars),
  commits: `${full(one.commits)} ${one.commits === 1 ? "commit" : "commits"}`,
});

// The columns are as wide as their widest text.
function drawRows(rows, first, line) {
  const columnOf = (key) =>
    widest(
      rows.map((row) => row[key]),
      13,
    );
  const starX = RIGHT - columnOf("stars") - 22;
  const commitsX = starX - GAP;
  const nameRoom = commitsX - columnOf("commits") - GAP - MARGIN;
  return rows.flatMap((row, i) => {
    const y = first + i * line;
    return [
      text("text", MARGIN, y, 14, fit(row.name, 14, nameRoom, true), { bold: true }),
      text("text", commitsX, y, 13, row.commits, { anchor: "end" }),
      icon("star", starX, y - 12.5),
      text("text", RIGHT, y, 13, row.stars, { anchor: "end" }),
    ];
  });
}

export default {
  id: "contributed",
  name: "Top contributed repositories",
  options: [
    "theme",
    "title_color",
    "text_color",
    "icon_color",
    "border_color",
    "bg_color",
    "limit",
    "combine_all_yearly_contributions",
    "order_by",
    "hide_title",
    "custom_title",
    "hide_border",
    "border_radius",
    "line_height",
  ],
  needs: (options) => [isAllYears(options) ? "contributed:all" : "contributed"],

  render(data, options) {
    const rows = choose(data, options).map(toRow);
    const when = isAllYears(options) ? "" : ", last year";
    const title = options.custom_title || `${possessive(owner(data.user))} top contributed repositories${when}`;
    const none = isAllYears(options)
      ? "No commits in public repositories yet"
      : "No commits in repositories of other people in the last year";

    const titled = hasTitle(options);
    const first = titled ? 66 : 36;
    const line = number(options.line_height, 28, 18, 60);
    const body = rows.length ? drawRows(rows, first, line) : [text("text", MARGIN, first, 14, none)];
    if (titled) body.unshift(titleLine(title, WIDTH));

    return frame({
      width: WIDTH,
      height: Math.round(first + Math.max(0, rows.length - 1) * line + 24),
      title,
      sets: palette(options, { themes, roles }),
      body,
      description: rows.map((row) => `${row.name}: ${row.commits}, ${row.allStars} stars`).join(". ") || none,
      ...boxOptions(options),
    });
  },
};
