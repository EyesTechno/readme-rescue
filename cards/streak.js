import { named } from "../src/color-names.js";
import { today, until, weekday, move } from "../src/days.js";
import { fit, frame, list, number, owner, palette, round, short, text, yes } from "../src/svg.js";
import { speaks, words } from "../src/words.js";
import * as themes from "../themes/streak.js";

const roles = {
  background: { option: "background" }, border: { option: "border" }, stroke: { option: "stroke", usual: "border" },
  ring: { option: "ring" }, fire: { option: "fire", usual: "accent" },
  number: { option: "currStreakNum", theme: "currStreakNum", usual: "text", text: true }, sides: { option: "sideNums", theme: "sideNums", usual: "text", text: true },
  label: { option: "currStreakLabel", theme: "currStreakLabel", usual: "ring", text: true }, labels: { option: "sideLabels", theme: "sideLabels", usual: "text", text: true },
  dates: { option: "dates", usual: "muted", text: true },
};
// The original also takes colours by name.
const hexed = (options) => ({ ...options, ...Object.fromEntries(Object.values(roles).map(({ option }) => [option, named(options[option])])) });
const NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const isOn = (date, excluded) => excluded.includes(NAMES[weekday(date)]);

// The current and the longest streak. Today does not break it until it ends, and an excluded day never does.
export function streaks(days, { weekly = false, excluded = [] } = {}) {
  let steps = days;
  if (weekly) {
    const weeks = new Map();
    for (const { date, count } of days) { const sunday = move(date, -weekday(date)); weeks.set(sunday, (weeks.get(sunday) ?? 0) + count); }
    steps = [...weeks].map(([date, count]) => ({ date, count }));
  }
  const none = { length: 0 };
  let current = none, longest = none;
  steps.forEach(({ date, count }, i) => {
    if (count > 0 || (!weekly && current.length && isOn(date, excluded))) current = { length: current.length + 1, start: current.start ?? date, end: date };
    else if (i < steps.length - 1) current = none;
    if (current.length > longest.length) longest = current;
  });
  return { total: days.reduce((sum, day) => sum + day.count, 0), first: days.find((day) => day.count > 0)?.date, current, longest };
}

export default {
  id: "streak",
  name: "Streak",
  options: ["theme", "background", "border", "stroke", "ring", "fire", "currStreakNum", "sideNums", "currStreakLabel", "sideLabels", "dates", "hide_border", "border_radius", "date_format", "mode", "exclude_days", "short_numbers", "timezone", "starting_year", "card_width", "card_height", "hide_total_contributions", "hide_current_streak", "hide_longest_streak", "locale"],
  accepts: (name, value) => name !== "locale" || speaks(value),
  needs: () => ["years"],

  render({ user, years }, options, { now }) {
    const t = words(options.locale), last = today(now, options.timezone), from = number(options.starting_year, 0, 0, 9999), weekly = options.mode === "weekly";
    const days = until(years.filter((one) => one.year >= from).flatMap((one) => one.days), last);
    const { total, first, current, longest } = streaks(days, { weekly, excluded: list(options.exclude_days).map((day) => day.slice(0, 3).toLowerCase()) });
    const day = (date) => t.date(date, options.date_format, last), range = ({ start, end }) => (!start ? t("None yet") : start === end ? day(start) : `${day(start)} - ${day(end)}`);
    const shown = (value) => (yes(options.short_numbers) ? t.point(short(value)) : t.full(value));
    const parts = [
      !yes(options.hide_total_contributions) && { value: shown(total), label: t("Total contributions"), dates: first ? t("{date} - Present", { date: day(first) }) : t("None yet") },
      !yes(options.hide_current_streak) && { value: shown(current.length), label: weekly ? t("Week streak") : t("Current day streak"), dates: range(current), main: true },
      !yes(options.hide_longest_streak) && { value: shown(longest.length), label: weekly ? t("Longest week streak") : t("Longest day streak"), dates: range(longest) },
    ].filter(Boolean);
    const wide = Math.round(number(options.card_width, 495, Math.max(1, parts.length) * 150, 1200)), column = wide / Math.max(1, parts.length);
    const height = Math.round(number(options.card_height, 195, 170, 1200)), down = round((height - 195) / 2);
    const body = parts.map(({ value, label, dates, main }, i) => {
      const x = round(column * (i + 0.5)), middle = { anchor: "middle" }, room = column - 12;
      return (i ? `<path class="stroke-line" d="M${round(column * i)} ${28 - down}V${167 + down}"/>` : "") + (main
        ? `<circle class="ring-line" fill="none" stroke-width="5" cx="${x}" cy="72" r="40" stroke-dasharray="211.3 40" transform="rotate(-61 ${x} 72)"/><path class="fire" transform="translate(${round(x - 10)} 17)" d="M10 0c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 1-5 3-7 0 2 1 3 2 3 2-2 1-6 2-10z"/>`
          + text("number", x, 82, value.length > 5 ? 18 : 28, value, { bold: true, ...middle }) + text("label", x, 140, 14, fit(label, 14, room, true), { bold: true, ...middle })
        : text("sides", x, 82, value.length > 9 ? 20 : 28, value, { bold: true, ...middle }) + text("labels", x, 116, 14, fit(label, 14, room), middle))
        + text("dates", x, main ? 162 : 142, 12, fit(dates, 12, room), middle);
    });
    // The parts are placed for a height of 195, and move together to the middle of any other.
    if (down) body.unshift(`<g transform="translate(0 ${down})">`), body.push("</g>");
    return frame({
      width: wide, height, lang: t.lang, title: t("{name}'s contribution streak", { name: owner(user) }), sets: palette(hexed(options), { themes, roles }), body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.border_radius, 6, 0, 97),
      description: parts.map(({ value, label, dates }) => `${label}: ${value} (${dates})`).join(". "),
    });
  },
};
