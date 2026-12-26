import { named } from "../src/color-names.js";
import { move, today, until, weekday } from "../src/days.js";
import { fit } from "../src/measure.js";
import { round, short } from "../src/numbers.js";
import { list, number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { frame, text } from "../src/svg.js";
import { owner, speaks, words } from "../src/words.js";
import * as themes from "../themes/streak.js";

// The number and the label in the middle have their own colours, apart from the ones at the sides.
const roles = {
  background: { option: "background" },
  border: { option: "border" },
  stroke: { option: "stroke", usual: "border" },
  ring: { option: "ring" },
  fire: { option: "fire", usual: "accent" },
  number: { option: "currStreakNum", theme: "currStreakNum", usual: "text", text: true },
  sides: { option: "sideNums", theme: "sideNums", usual: "text", text: true },
  label: { option: "currStreakLabel", theme: "currStreakLabel", usual: "ring", text: true },
  labels: { option: "sideLabels", theme: "sideLabels", usual: "text", text: true },
  dates: { option: "dates", usual: "muted", text: true },
};

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
// Everything in the card is placed for this height.
const HEIGHT = 195;
const COLUMN = 150;
const FLAME = "M10 0c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 1-5 3-7 0 2 1 3 2 3 2-2 1-6 2-10z";
const CENTERED = { anchor: "middle" };
const BOLD = { bold: true, ...CENTERED };

// The original also takes colours by name.
function withNamedColors(options) {
  const colors = Object.values(roles).map(({ option }) => [option, named(options[option])]);
  return { ...options, ...Object.fromEntries(colors) };
}

// The contributions of each week, by its Sunday.
function byWeek(days) {
  const weeks = new Map();
  for (const { date, count } of days) {
    const sunday = move(date, -weekday(date));
    weeks.set(sunday, (weeks.get(sunday) ?? 0) + count);
  }
  return Array.from(weeks, ([date, count]) => ({ date, count }));
}

// The current and the longest streak. Today does not break it until it ends, and an excluded day never does.
export function streaks(days, { weekly = false, excluded = [] } = {}) {
  const steps = weekly ? byWeek(days) : days;
  const isExcluded = (date) => !weekly && excluded.includes(WEEKDAYS[weekday(date)]);
  const none = { length: 0 };
  let current = none;
  let longest = none;
  steps.forEach(({ date, count }, i) => {
    const isLast = i === steps.length - 1;
    const goesOn = count > 0 || (current.length > 0 && isExcluded(date));
    if (goesOn) current = { length: current.length + 1, start: current.start ?? date, end: date };
    else if (!isLast) current = none;
    if (current.length > longest.length) longest = current;
  });
  return {
    total: days.reduce((sum, day) => sum + day.count, 0),
    first: days.find((day) => day.count > 0)?.date,
    current,
    longest,
  };
}

// The parts to show, from left to right: a number, what it is and its dates.
function chooseParts({ total, first, current, longest }, options, t, last) {
  const weekly = options.mode === "weekly";
  const day = (date) => t.date(date, options.date_format, last);
  const range = ({ start, end }) => {
    if (!start) return t("None yet");
    return start === end ? day(start) : `${day(start)} - ${day(end)}`;
  };
  const write = (value) => (yes(options.short_numbers) ? t.point(short(value)) : t.full(value));
  return [
    !yes(options.hide_total_contributions) && {
      value: write(total),
      label: t("Total contributions"),
      dates: first ? t("{date} - Present", { date: day(first) }) : t("None yet"),
    },
    !yes(options.hide_current_streak) && {
      value: write(current.length),
      label: weekly ? t("Week streak") : t("Current day streak"),
      dates: range(current),
      isCurrent: true,
    },
    !yes(options.hide_longest_streak) && {
      value: write(longest.length),
      label: weekly ? t("Longest week streak") : t("Longest day streak"),
      dates: range(longest),
    },
  ].filter(Boolean);
}

const drawSide = ({ value, label, dates }, x, room) => [
  text("sides", x, 82, value.length > 9 ? 20 : 28, value, BOLD),
  text("labels", x, 116, 14, fit(label, 14, room), CENTERED),
  text("dates", x, 142, 12, fit(dates, 12, room), CENTERED),
];

// The current streak has a ring around, open at the top for the flame.
const drawCurrent = ({ value, label, dates }, x, room) => [
  `<circle class="ring-line" fill="none" stroke-width="5" cx="${x}" cy="72" r="40"` +
    ` stroke-dasharray="211.3 40" transform="rotate(-61 ${x} 72)"/>`,
  `<path class="fire" transform="translate(${round(x - 10)} 17)" d="${FLAME}"/>`,
  text("number", x, 82, value.length > 5 ? 18 : 28, value, BOLD),
  text("label", x, 140, 14, fit(label, 14, room, true), BOLD),
  text("dates", x, 162, 12, fit(dates, 12, room), CENTERED),
];

export default {
  id: "streak",
  name: "Streak",
  options: [
    "theme",
    "background",
    "border",
    "stroke",
    "ring",
    "fire",
    "currStreakNum",
    "sideNums",
    "currStreakLabel",
    "sideLabels",
    "dates",
    "hide_border",
    "border_radius",
    "date_format",
    "mode",
    "exclude_days",
    "short_numbers",
    "timezone",
    "starting_year",
    "card_width",
    "card_height",
    "hide_total_contributions",
    "hide_current_streak",
    "hide_longest_streak",
    "locale",
  ],
  accepts: (name, value) => name !== "locale" || speaks(value),
  needs: () => ["years"],

  render({ user, years }, options, { now }) {
    const t = words(options.locale);
    const last = today(now, options.timezone);
    const firstYear = number(options.starting_year, 0, 0, 9999);
    const days = until(
      years.filter(({ year }) => year >= firstYear).flatMap((year) => year.days),
      last,
    );
    const excluded = list(options.exclude_days).map((day) => day.slice(0, 3).toLowerCase());
    const found = streaks(days, { weekly: options.mode === "weekly", excluded });
    const parts = chooseParts(found, options, t, last);

    const columns = Math.max(1, parts.length);
    const wide = Math.round(number(options.card_width, 495, columns * COLUMN, 1200));
    const column = wide / columns;
    const height = Math.round(number(options.card_height, HEIGHT, 170, 1200));
    const down = round((height - HEIGHT) / 2);
    const body = parts.map((part, i) => {
      const draw = part.isCurrent ? drawCurrent : drawSide;
      const divider = `<path class="stroke-line" d="M${round(column * i)} ${28 - down}V${167 + down}"/>`;
      return (i ? divider : "") + draw(part, round(column * (i + 0.5)), column - 12).join("");
    });
    // The parts move together to the middle of any other height.
    const placed = down ? [`<g transform="translate(0 ${down})">`, ...body, "</g>"] : body;

    return frame({
      width: wide,
      height,
      lang: t.lang,
      title: t("{name}'s contribution streak", { name: owner(user) }),
      sets: palette(withNamedColors(options), { themes, roles }),
      body: placed,
      border: !yes(options.hide_border),
      radius: number(options.border_radius, 6, 0, 97),
      description: parts.map(({ value, label, dates }) => `${label}: ${value} (${dates})`).join(". "),
    });
  },
};
