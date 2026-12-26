import { format, isDate, today, until } from "../src/days.js";
import { width } from "../src/measure.js";
import { full, round, short } from "../src/numbers.js";
import { no, number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { frame, heading, text } from "../src/svg.js";
import { owner, possessive } from "../src/words.js";
import * as themes from "../themes/activity-graph.js";

const roles = {
  background: { option: "bg_color" },
  border: { option: "border_color" },
  title: { option: "title_color", text: true },
  text: { option: "color", text: true },
  line: { option: "line", usual: "ring" },
  point: { option: "point", usual: "accent" },
  area: { option: "area_color", usual: "ring" },
};

const WIDTH = 1200;
const LEFT = 90;
const RIGHT = WIDTH - 40;
// The least space between a date and the edge of the card.
const EDGE = 8;

const TEXT_SIZE = 18;
const SMALL_TEXT_SIZE = 30;

// The size of the picture on the screen, not the one of the screen. On a phone, the texts of a graph this wide
// would be tiny, so there are fewer and bigger. "many" are the texts for a wide picture, and "few" for a small one.
const SMALL =
  `@media(max-width:600px){.axis{font-size:${SMALL_TEXT_SIZE}px}.side{transform:translateY(4px)}.many{display:none}}` +
  "@media(min-width:600.02px){.few{display:none}}";
// The least room that each number needs.
const NUMBERS = [
  { also: "axis side many", room: 22 },
  { also: "axis side few", room: 34 },
];
// How many dates there are at most, and how far below the graph.
const DATES = [
  { also: "axis many", size: TEXT_SIZE, most: 16, below: 30 },
  { also: "axis few", size: SMALL_TEXT_SIZE, most: 6, below: 40 },
];

// Round steps, never less than 1 because there are no half contributions.
export function scale(most) {
  const rough = Math.max(1, most / 5);
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((times) => times * size).find((one) => one >= rough);
  return { step, top: Math.max(step, Math.ceil(most / step) * step) };
}

// The days to draw: between two dates, or the last ones. Today only counts once there is something in it.
export function pick({ user, years }, options, now) {
  const last = today(now);
  const { from, to } = options;
  if (isDate(from) && isDate(to) && from < to && to <= last) {
    const all = years.flatMap((year) => year.days);
    return until(all, last).filter(({ date }) => date >= from && date <= to);
  }
  const days = until(user.days, last);
  if (days.at(-1)?.count === 0) days.pop();
  return days.slice(-Math.round(number(options.days, 31, 2, 90)));
}

// The horizontal lines with their numbers. Without a grid, only the one at 0.
function drawScale({ step, top }, y, hasGrid) {
  const body = [];
  const height = y(0) - y(top);
  for (let count = 0; count <= top; count += step) {
    if (hasGrid || !count) {
      body.push(`<path class="text-line" opacity="${count ? ".15" : ".4"}" d="M${LEFT} ${y(count)}H${RIGHT}"/>`);
    }
    // Only the numbers with room, in a graph that is not tall.
    for (const { also, room } of NUMBERS) {
      const every = Math.ceil((room * top) / height / step) * step;
      if (count % every === 0) {
        body.push(text("text", LEFT - 14, y(count) + 6, 18, short(count), { anchor: "end", also }));
      }
    }
  }
  return body;
}

// The dates under the graph, counted from the last one. The month is only in the first of each.
function drawDates(days, x, bottom) {
  return DATES.flatMap(({ also, size, most, below }) => {
    const every = Math.ceil(days.length / most);
    const isShown = (i) => (days.length - 1 - i) % every === 0;
    return days.flatMap(({ date }, i) => {
      if (!isShown(i)) return [];
      const isFirstOfMonth = i < every || Number(date.slice(8)) <= every;
      const written = format(date, isFirstOfMonth ? "M j" : "j", date);
      // The last point is close to the edge, so a long date there is moved to the left.
      const furthest = WIDTH - EDGE - width(written, size) / 2;
      const middle = round(Math.min(x(i), furthest));
      return [text("text", middle, bottom + below, TEXT_SIZE, written, { anchor: "middle", also })];
    });
  });
}

function drawLine(days, x, y, hasArea) {
  const points = days.map(({ count }, i) => `${x(i)} ${y(count)}`).join("L");
  const area = `<path class="area" opacity=".2" d="M${x(0)} ${y(0)}L${points}V${y(0)}z"/>`;
  const radius = days.length > 45 ? 3 : 5;
  const dots = days.map(({ count }, i) => `<circle cx="${x(i)}" cy="${y(count)}" r="${radius}"/>`);
  const stroke = 'fill="none" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
  return [
    ...(hasArea ? [area] : []),
    `<path class="line-line" ${stroke} d="M${points}"/>`,
    `<g class="point">${dots.join("")}</g>`,
  ];
}

function describe(days, most) {
  if (!days.length) return "No contributions";
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const first = days[0].date;
  const [from, to] = [first, days.at(-1).date].map((date) => format(date, "M j, Y", first));
  return `${full(total)} contributions from ${from} to ${to}. The most in a day: ${full(most)}.`;
}

export default {
  id: "activity-graph",
  name: "Activity graph",
  options: [
    "theme",
    "bg_color",
    "border_color",
    "color",
    "title_color",
    "line",
    "point",
    "area",
    "area_color",
    "hide_border",
    "hide_title",
    "custom_title",
    "radius",
    "height",
    "days",
    "from",
    "to",
    "grid",
  ],
  needs: ({ from, to }) => (isDate(from) && isDate(to) ? ["years"] : []),

  render(data, options, { now }) {
    const days = pick(data, options, now);
    const most = days.reduce((high, day) => Math.max(high, day.count), 0);
    const axis = scale(most);
    const title = options.custom_title || `${possessive(owner(data.user))} contribution graph`;
    const hasTitle = !yes(options.hide_title);

    const height = Math.round(number(options.height, 420, 200, 600));
    const top = hasTitle ? 80 : 40;
    const bottom = height - 70;
    const x = (i) => round(LEFT + (RIGHT - LEFT) * (days.length > 1 ? i / (days.length - 1) : 0.5));
    const y = (count) => round(bottom - ((bottom - top) * count) / axis.top);

    const body = [
      ...(hasTitle ? [heading(title, LEFT, 45, RIGHT - LEFT, 26)] : []),
      ...drawScale(axis, y, !no(options.grid)),
      ...drawDates(days, x, bottom),
      ...(days.length ? drawLine(days, x, y, yes(options.area)) : []),
    ];
    return frame({
      width: WIDTH,
      height,
      title,
      // Without a colour of its own, the title has the one of the texts.
      sets: palette({ title_color: options.color, ...options }, { themes, roles }),
      body,
      border: !yes(options.hide_border),
      radius: number(options.radius, 6, 0, 16),
      css: SMALL,
      description: describe(days, most),
    });
  },
};
