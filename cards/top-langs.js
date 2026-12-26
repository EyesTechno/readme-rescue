import { dot, fill, shareBar, strip, stripEdge, withColor } from "../src/language-shapes.js";
import { fit, width } from "../src/measure.js";
import { bytes, round } from "../src/numbers.js";
import { list, number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { MARGIN, boxOptions, hasTitle, roles, titleLine } from "../src/readme-stats-card.js";
import { frame, text } from "../src/svg.js";
import { speaks, words } from "../src/words.js";
import * as themes from "../themes/readme-stats.js";

const LEGEND_LINE = 25;
const RING_LINE = 28;
const BAR_LINE = 40;

// The size of each language in the repositories that are not forks, and in how many it is.
function addUp(repositories, options) {
  const excluded = list(options.exclude_repo);
  const hidden = list(options.hide).map((name) => name.toLowerCase());
  const counted = repositories.filter(({ fork, name }) => !fork && !excluded.includes(name));
  const found = new Map();
  for (const { name, color, size } of counted.flatMap((repository) => repository.languages)) {
    if (hidden.includes(name.toLowerCase())) continue;
    const language = found.get(name) || { name, color, size: 0, count: 0 };
    language.size += size;
    language.count++;
    found.set(name, language);
  }
  return [...found.values()];
}

// The first languages, with the percentage that each one is of them.
export function languages(repositories, options) {
  const sizeWeight = number(options.size_weight, 1, 0, 10);
  const countWeight = number(options.count_weight, 0, 0, 10);
  const usualCount = ["compact", "donut-vertical", "pie"].includes(options.layout) ? 6 : 5;
  const top = addUp(repositories, options)
    .map((one) => ({ ...one, weight: one.size ** sizeWeight * one.count ** countWeight }))
    .filter((one) => one.weight > 0)
    .sort((a, b) => b.weight - a.weight || (a.name < b.name ? -1 : 1))
    .slice(0, number(options.langs_count, usualCount, 1, 20));
  const total = top.reduce((sum, one) => sum + one.weight, 0);
  return top.map((one) => ({ ...one, share: (one.weight / total) * 100 }));
}

// A part of a ring, or of a circle if "inner" is 0. "from" and "to" go from 0 to 1, clockwise from the top.
export function slice(x, y, outer, inner, from, to) {
  const at = (radius, turn) => {
    const angle = 2 * Math.PI * turn;
    return `${round(x + radius * Math.sin(angle))} ${round(y - radius * Math.cos(angle))}`;
  };
  // An arc cannot end where it starts, so each one is drawn in two halves.
  const arc = (radius, start, end, side) => {
    const half = (turn) => `A${radius} ${radius} 0 0 ${side} ${at(radius, turn)}`;
    return half((start + end) / 2) + half(end);
  };
  const isWhole = to - from > 0.9999;
  const outside = at(outer, from) + arc(outer, from, to, 1);
  if (inner) return `M${outside}${isWhole ? "zM" : "L"}${at(inner, to)}${arc(inner, to, from, 0)}z`;
  return isWhole ? `M${outside}z` : `M${x} ${y}L${outside}z`;
}

function drawChart(top, { x, y, outer, inner }) {
  let end = 0;
  const parts = top.map((language) => {
    const start = end;
    end += language.share / 100;
    const path = `<path d="${slice(x, y, outer, inner, start, end)}" ${fill(language)}/>`;
    return { path, isFaint: language.isFaint };
  });
  // The ones with a line go last, so no other slice covers it.
  const inOrder = [...parts.filter((one) => !one.isFaint), ...parts.filter((one) => one.isFaint)];
  return inOrder.map(({ path }) => path).join("");
}

// The names, each with its dot. They go down the first column and then the next.
function drawLegend(top, { y: first, room, columns, line, size }) {
  const rows = Math.ceil(top.length / columns);
  const column = room / columns;
  return top.map((language, i) => {
    const x = MARGIN + Math.floor(i / rows) * column;
    const y = first + (i % rows) * line;
    const name = fit(language.name, size, column - 22 - width(language.amount, size));
    return dot(language, x + 5, y - size * 0.36) + text("text", x + 15, y, size, `${name} ${language.amount}`);
  });
}

// The names in two columns, with the height of the card that ends there.
function twoColumns(top, y, room) {
  return {
    body: drawLegend(top, { y, room, columns: 2, line: LEGEND_LINE, size: 11 }),
    height: y + Math.ceil(top.length / 2) * LEGEND_LINE - 5,
  };
}

// The layouts. Each one starts at "start" and gives its pieces and the height of the card.
function drawEmpty(start, t) {
  return { body: [text("text", MARGIN, start + 12, 13, t("No public code yet"))], height: start + 35 };
}

function drawPie(top, { start, wide, room }, inner) {
  const pie = drawChart(top, { x: wide / 2, y: start + 85, outer: 85, inner });
  const { body, height } = twoColumns(top, start + 205, room);
  return { body: [pie, ...body], height };
}

function drawDonut(top, { start, wide }) {
  const names = top.length * RING_LINE;
  const tall = Math.max(140, names);
  const ring = drawChart(top, { x: wide - 95, y: start + tall / 2, outer: 68, inner: 48 });
  const first = start + (tall - names) / 2 + 18;
  const legend = drawLegend(top, { y: first, room: wide - 205, columns: 1, line: RING_LINE, size: 12 });
  return { body: [ring, ...legend], height: start + tall + 20 };
}

function drawCompact(top, { start, room }, hasBars) {
  if (!hasBars) return twoColumns(top, start + 8, room);
  const place = { x: MARGIN, y: start, width: room };
  const edge = top.some((one) => one.isFaint) ? [stripEdge(place, ".55")] : [];
  const { body, height } = twoColumns(top, start + 30, room);
  return { body: [strip(top, place), ...edge, ...body], height };
}

function drawBars(top, { start, wide, room }) {
  const body = top.flatMap((language, i) => {
    const y = start + 10 + i * BAR_LINE;
    const name = fit(language.name, 14, room - 10 - width(language.amount, 13));
    return [
      text("text", MARGIN, y, 14, name),
      text("text", wide - MARGIN, y, 13, language.amount, { anchor: "end" }),
      shareBar(language, { x: MARGIN, y: y + 8, width: room }),
    ];
  });
  return { body, height: start + top.length * BAR_LINE + 5 };
}

export default {
  id: "top-langs",
  name: "Top languages",
  options: [
    "theme",
    "title_color",
    "text_color",
    "border_color",
    "bg_color",
    "layout",
    "langs_count",
    "hide",
    "exclude_repo",
    "size_weight",
    "count_weight",
    "hide_title",
    "custom_title",
    "hide_border",
    "hide_progress",
    "stats_format",
    "border_radius",
    "card_width",
    "locale",
  ],
  layouts: ["normal", "compact", "donut", "donut-vertical", "pie"],
  accepts: (name, value) => name !== "locale" || speaks(value),
  needs: () => ["repositories"],

  render({ repositories }, options) {
    const t = words(options.locale);
    const sets = palette(options, { themes, roles });
    const amountOf = ({ size, share }) =>
      t.point(options.stats_format === "bytes" ? bytes(size) : `${share.toFixed(2)}%`);
    const top = languages(repositories, options)
      .map(withColor((language) => language.color, sets))
      .map((language) => ({ ...language, amount: amountOf(language) }));

    const { layout } = options;
    const hasBars = !yes(options.hide_progress);
    const isDonut = layout === "donut" && hasBars;
    const wide = Math.round(number(options.card_width, 300, 280, 1200)) + (isDonut ? 50 : 0);
    const place = { start: hasTitle(options) ? 55 : 25, wide, room: wide - 2 * MARGIN };

    const draw = () => {
      if (!top.length) return drawEmpty(place.start, t);
      if (layout === "pie") return drawPie(top, place, 0);
      if (layout === "donut-vertical") return drawPie(top, place, 55);
      if (isDonut) return drawDonut(top, place);
      if (layout === "compact" || !hasBars) return drawCompact(top, place, hasBars);
      return drawBars(top, place);
    };
    const { body, height } = draw();
    const title = options.custom_title || t("Most used languages");
    return frame({
      width: wide,
      height,
      title,
      lang: t.lang,
      sets,
      body: hasTitle(options) ? [titleLine(title, wide), ...body] : body,
      description: top.map(({ name, amount }) => `${name}: ${amount}`).join(". ") || t("No public code yet"),
      ...boxOptions(options),
    });
  },
};
