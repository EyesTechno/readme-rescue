import { languageColor } from "../src/language-colors.js";
import { dot, shareBar, strip, stripEdge, withColor } from "../src/language-shapes.js";
import { fit, widest, width } from "../src/measure.js";
import { full } from "../src/numbers.js";
import { list, number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { MARGIN, boxOptions, hasTitle, roles, titleLine } from "../src/readme-stats-card.js";
import { frame, text } from "../src/svg.js";
import * as themes from "../themes/readme-stats.js";

const RANGES = {
  last_7_days: "last 7 days",
  last_30_days: "last 30 days",
  last_6_months: "last 6 months",
  last_year: "last year",
};
const COMPACT_LINE = 25;
const GAP = 15;

// 3660 is "1 h 1 min".
export function time(seconds) {
  const allMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(allMinutes / 60);
  const minutes = allMinutes % 60;
  const parts = [hours && `${full(hours)} h`, (minutes || !hours) && `${minutes} min`];
  return parts.filter(Boolean).join(" ");
}

// The languages with a minute or more. The shares are of the ones shown.
export function languages({ languages: all }, options) {
  const hidden = list(options.hide).map((name) => name.toLowerCase());
  const top = all
    .filter(({ name, seconds }) => seconds >= 60 && !hidden.includes(name.trim().toLowerCase()))
    .sort((a, b) => b.seconds - a.seconds || (a.name < b.name ? -1 : 1))
    .slice(0, number(options.langs_count, 10, 1, 50));
  const total = top.reduce((sum, one) => sum + one.seconds, 0);
  return top.map((one) => ({ ...one, share: (one.seconds / total) * 100 }));
}

// The layouts. Each one starts at "start" and gives its pieces and the height of the card.
const drawEmpty = (none, start) => ({ body: [text("text", MARGIN, start + 12, 14, none)], height: start + 35 });

// Two columns, filled from left to right.
function drawCompact(top, { start, room }, hasBars) {
  const place = { x: MARGIN, y: start, width: room };
  const body = hasBars ? [strip(top, place), stripEdge(place, ".3")] : [];
  const first = start + (hasBars ? 32 : 10);
  const column = room / 2;
  top.forEach((language, i) => {
    const x = MARGIN + (i % 2) * column;
    const y = first + Math.floor(i / 2) * COMPACT_LINE;
    const name = fit(language.name, 12, column - 30 - width(` ${language.amount}`, 12));
    body.push(dot(language, x + 5, y - 4), text("text", x + 16, y, 12, `${name} ${language.amount}`));
  });
  return { body, height: first + Math.ceil(top.length / 2) * COMPACT_LINE - 5 };
}

// Name, bar and time, in columns as wide as their widest text.
function drawRows(top, { start, wide, room }, line, hasBars) {
  const columnOf = (key, most) =>
    Math.min(
      most,
      widest(
        top.map((one) => one[key]),
        14,
        true,
      ),
    );
  const amounts = columnOf("amount", room / 2);
  const names = columnOf("name", hasBars ? room * 0.35 : room - amounts - GAP);
  const barX = MARGIN + names + GAP;
  const barWidth = wide - MARGIN - amounts - GAP - barX;
  const first = start + 12;

  const body = top.flatMap((language, i) => {
    const y = first + i * line;
    return [
      text("text", MARGIN, y, 14, fit(language.name, 14, names, true), { bold: true }),
      text("text", wide - MARGIN, y, 14, language.amount, { anchor: "end" }),
      ...(hasBars ? [shareBar(language, { x: barX, y: y - 9, width: barWidth })] : []),
    ];
  });
  return { body, height: first + (top.length - 1) * line + 24 };
}

export default {
  id: "wakatime",
  name: "WakaTime",
  options: [
    "theme",
    "title_color",
    "text_color",
    "border_color",
    "bg_color",
    "layout",
    "langs_count",
    "hide",
    "display_format",
    "hide_progress",
    "hide_title",
    "custom_title",
    "hide_border",
    "border_radius",
    "card_width",
    "line_height",
  ],
  layouts: ["normal", "compact"],
  needs: () => ["wakatime"],

  render({ wakatime }, options) {
    const sets = palette(options, { themes, roles });
    const percent = ({ share }) => `${share.toFixed(2)}%`;
    const amountOf = (language) => (options.display_format === "percent" ? percent(language) : time(language.seconds));
    const top = languages(wakatime, options)
      .map(withColor((language) => languageColor(language.name), sets))
      .map((language) => ({ ...language, amount: amountOf(language) }));

    const isCompact = options.layout === "compact";
    const hasBars = !yes(options.hide_progress);
    const wide = Math.round(number(options.card_width, 495, isCompact ? 400 : 300, 1200));
    const place = { start: hasTitle(options) ? 55 : 25, wide, room: wide - 2 * MARGIN };
    const none = wakatime.visible ? "No coding activity in this time" : "The languages are not public on WakaTime";

    const draw = () => {
      if (!top.length) return drawEmpty(none, place.start);
      if (isCompact) return drawCompact(top, place, hasBars);
      return drawRows(top, place, number(options.line_height, 28, 18, 60), hasBars);
    };
    const { body, height } = draw();
    const title = options.custom_title || `WakaTime, ${RANGES[wakatime.range] ?? (wakatime.since || "all time")}`;
    const said = top.map((language) => `${language.name}: ${time(language.seconds)}, ${percent(language)}`);
    return frame({
      width: wide,
      height: Math.round(height),
      title,
      sets,
      body: hasTitle(options) ? [titleLine(title, wide), ...body] : body,
      description: said.join(". ") || none,
      ...boxOptions(options),
    });
  },
};
