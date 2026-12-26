import { behind, color, contrast, hex } from "../src/color.js";
import { bytes, fit, frame, heading, list, number, palette, round, text, width, yes } from "../src/svg.js";
import { speaks, words } from "../src/words.js";
import * as themes from "../themes/readme-stats.js";

const roles = {
  background: { option: "bg_color" }, border: { option: "border_color" },
  title: { option: "title_color", text: true }, text: { option: "text_color", text: true },
};
const own = (language) => color(language.color) || color("858585");
// A colour that is almost the one behind it gets a thin line around, or nobody would see it.
const EDGE = 'class="text-line" stroke-opacity=".55"';
const paint = (language) => `fill="${hex(own(language))}"${language.faint ? ` ${EDGE}` : ""}`;

// Adds up the languages of the repositories that are not forks.
export function languages(repositories, options) {
  const excluded = list(options.exclude_repo), hidden = list(options.hide).map((name) => name.toLowerCase()), found = new Map();
  for (const repository of repositories) {
    if (repository.fork || excluded.includes(repository.name)) continue;
    for (const { name, color: own, size } of repository.languages) {
      if (hidden.includes(name.toLowerCase())) continue;
      const one = found.get(name) || { name, color: own, size: 0, count: 0 };
      one.size += size;
      one.count++;
      found.set(name, one);
    }
  }
  const usual = ["compact", "donut-vertical", "pie"].includes(options.layout) ? 6 : 5;
  const weigh = (one) => one.size ** number(options.size_weight, 1, 0, 10) * one.count ** number(options.count_weight, 0, 0, 10);
  const top = [...found.values()].map((one) => ({ ...one, weight: weigh(one) })).filter((one) => one.weight > 0)
    .sort((a, b) => b.weight - a.weight || (a.name < b.name ? -1 : 1)).slice(0, number(options.langs_count, usual, 1, 20));
  const total = top.reduce((sum, one) => sum + one.weight, 0);
  return top.map((one) => ({ ...one, share: one.weight / total * 100 }));
}

// A part of a ring, or of a circle if "inner" is 0. "from" and "to" go from 0 to 1, clockwise from the top.
export function slice(x, y, outer, inner, from, to) {
  const at = (radius, turn) => `${round(x + radius * Math.sin(2 * Math.PI * turn))} ${round(y - radius * Math.cos(2 * Math.PI * turn))}`;
  // An arc cannot end where it starts, so each one is drawn in two halves.
  const arc = (radius, start, end, side) => `A${radius} ${radius} 0 0 ${side} ${at(radius, (start + end) / 2)}A${radius} ${radius} 0 0 ${side} ${at(radius, end)}`;
  const whole = to - from > 0.9999;
  if (!inner) return whole ? `M${at(outer, from)}${arc(outer, from, to, 1)}z` : `M${x} ${y}L${at(outer, from)}${arc(outer, from, to, 1)}z`;
  return `M${at(outer, from)}${arc(outer, from, to, 1)}${whole ? "zM" : "L"}${at(inner, to)}${arc(inner, to, from, 0)}z`;
}
function chart(top, x, y, outer, inner) {
  let from = 0;
  const parts = top.map((one) => {
    const start = from;
    from += one.share / 100;
    return { faint: one.faint, path: `<path d="${slice(x, y, outer, inner, start, from)}" ${paint(one)}/>` };
  });
  // The ones with a line go last, so no other slice covers it.
  return [...parts.filter((one) => !one.faint), ...parts.filter((one) => one.faint)].map((one) => one.path).join("");
}
// The names, each with its dot. They go down the first column and then the next.
function legend(top, { x: left, y: first, room, columns, gap, size }) {
  const each = Math.ceil(top.length / columns), column = room / columns;
  return top.map((one, i) => {
    const x = left + Math.floor(i / each) * column, y = first + (i % each) * gap;
    return `<circle cx="${round(x + 5)}" cy="${round(y - size * 0.36)}" r="5" ${paint(one)}/>` + text("text", x + 15, y, size, `${fit(one.name, size, column - 22 - width(one.amount, size))} ${one.amount}`);
  });
}

export default {
  id: "top-langs",
  name: "Top languages",
  options: ["theme", "title_color", "text_color", "border_color", "bg_color", "layout", "langs_count", "hide", "exclude_repo", "size_weight", "count_weight", "hide_title", "custom_title", "hide_border", "hide_progress", "stats_format", "border_radius", "card_width", "locale"],
  layouts: ["normal", "compact", "donut", "donut-vertical", "pie"],
  accepts: (name, value) => name !== "locale" || speaks(value),
  needs: () => ["repositories"],

  render({ repositories }, options) {
    const t = words(options.locale), sets = palette(options, { themes, roles }), under = sets.flatMap((set) => behind(set.background.stops));
    const top = languages(repositories, options).map((one) => ({
      ...one, faint: under.some((back) => contrast(own(one), back) < 1.3), amount: t.point(options.stats_format === "bytes" ? bytes(one.size) : `${one.share.toFixed(2)}%`),
    }));
    const title = options.custom_title || t("Most used languages"), titled = !yes(options.hide_title);
    const { layout } = options, bars = !yes(options.hide_progress), ring = layout === "donut" && bars, body = [];
    const wide = Math.round(number(options.card_width, 300, 280, 1200)) + (ring ? 50 : 0), start = titled ? 55 : 25, room = wide - 50;
    if (titled) body.push(heading(title, 25, 35, room));
    let height;
    if (!top.length) {
      body.push(text("text", 25, start + 12, 13, t("No public code yet")));
      height = start + 35;
    } else if (layout === "pie" || layout === "donut-vertical") {
      const first = start + 205;
      body.push(chart(top, wide / 2, start + 85, 85, layout === "pie" ? 0 : 55), ...legend(top, { x: 25, y: first, room, columns: 2, gap: 25, size: 11 }));
      height = first + Math.ceil(top.length / 2) * 25 - 5;
    } else if (ring) {
      const tall = Math.max(140, top.length * 28), first = start + (tall - top.length * 28) / 2 + 18;
      body.push(chart(top, wide - 95, start + tall / 2, 68, 48), ...legend(top, { x: 25, y: first, room: wide - 205, columns: 1, gap: 28, size: 12 }));
      height = start + tall + 20;
    } else if (layout === "compact" || !bars) {
      if (bars) {
        let x = 25;
        body.push(`<clipPath id="bar"><rect x="25" y="${start}" width="${room}" height="8" rx="4"/></clipPath><g clip-path="url(#bar)">${top.map((one) => {
          const from = x;
          x += room * one.share / 100;
          return `<rect x="${round(from)}" y="${start}" width="${round(x - from)}" height="8" fill="${hex(own(one))}"/>`;
        }).join("")}</g>`);
        if (top.some((one) => one.faint)) body.push(`<rect ${EDGE} fill="none" x="25" y="${start}" width="${room}" height="8" rx="4"/>`);
      }
      const first = start + (bars ? 30 : 8);
      body.push(...legend(top, { x: 25, y: first, room, columns: 2, gap: 25, size: 11 }));
      height = first + Math.ceil(top.length / 2) * 25 - 5;
    } else {
      top.forEach((one, i) => {
        const y = start + 10 + i * 40;
        body.push(
          text("text", 25, y, 14, fit(one.name, 14, room - 10 - width(one.amount, 13))), text("text", wide - 25, y, 13, one.amount, { anchor: "end" }),
          `<rect class="text" opacity=".15" x="25" y="${y + 8}" width="${room}" height="8" rx="4"/><rect x="25" y="${y + 8}" width="${round(Math.max(8, room * one.share / 100))}" height="8" rx="4" ${paint(one)}/>`,
        );
      });
      height = start + top.length * 40 + 5;
    }
    return frame({
      width: wide, height, title, lang: t.lang, sets, body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.border_radius, 6, 0, 50),
      description: top.map((one) => `${one.name}: ${one.amount}`).join(". ") || t("No public code yet"),
    });
  },
};
