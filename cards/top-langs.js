import { color, hex } from "../src/color.js";
import { fit, frame, heading, list, number, palette, round, text, width, yes } from "../src/svg.js";
import * as themes from "../themes/readme-stats.js";

const roles = {
  background: { option: "bg_color" }, border: { option: "border_color" },
  title: { option: "title_color", text: true }, text: { option: "text_color", text: true },
};
const paint = (language) => hex(color(language.color) || color("858585"));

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
  const compact = options.layout === "compact";
  const weigh = (one) => one.size ** number(options.size_weight, 1, 0, 10) * one.count ** number(options.count_weight, 0, 0, 10);
  const top = [...found.values()].map((one) => ({ ...one, weight: weigh(one) })).filter((one) => one.weight > 0)
    .sort((a, b) => b.weight - a.weight || (a.name < b.name ? -1 : 1)).slice(0, number(options.langs_count, compact ? 6 : 5, 1, 20));
  const total = top.reduce((sum, one) => sum + one.weight, 0);
  return top.map((one) => ({ ...one, share: one.weight / total * 100 }));
}

export default {
  id: "top-langs",
  name: "Top languages",
  options: ["theme", "title_color", "text_color", "border_color", "bg_color", "layout", "langs_count", "hide", "exclude_repo", "size_weight", "count_weight", "hide_title", "custom_title", "hide_border", "hide_progress", "border_radius", "card_width"],
  layouts: ["normal", "compact"],
  needs: () => ["repositories"],

  render({ repositories }, options) {
    const top = languages(repositories, options), title = options.custom_title || "Most used languages", titled = !yes(options.hide_title);
    const wide = Math.round(number(options.card_width, 300, 280, 1200)), start = titled ? 55 : 25, room = wide - 50, bars = !yes(options.hide_progress), body = [];
    if (titled) body.push(heading(title, 25, 35, room));
    let height;
    if (!top.length) {
      body.push(text("text", 25, start + 12, 13, "No public code yet"));
      height = start + 35;
    } else if (options.layout === "compact" || !bars) {
      if (bars) {
        let x = 25;
        body.push(`<clipPath id="bar"><rect x="25" y="${start}" width="${room}" height="8" rx="4"/></clipPath><g clip-path="url(#bar)">${top.map((one) => {
          const from = x;
          x += room * one.share / 100;
          return `<rect x="${round(from)}" y="${start}" width="${round(x - from)}" height="8" fill="${paint(one)}"/>`;
        }).join("")}</g>`);
      }
      const half = Math.ceil(top.length / 2), first = start + (bars ? 30 : 8), column = room / 2;
      top.forEach((one, i) => {
        const x = 25 + (i < half ? 0 : column), y = first + (i % half) * 25, share = `${one.share.toFixed(2)}%`;
        body.push(`<circle cx="${round(x + 5)}" cy="${y - 4}" r="5" fill="${paint(one)}"/>`, text("text", x + 15, y, 11, `${fit(one.name, 11, column - 22 - width(share, 11))} ${share}`));
      });
      height = first + half * 25 - 5;
    } else {
      top.forEach((one, i) => {
        const y = start + 10 + i * 40;
        body.push(
          text("text", 25, y, 14, fit(one.name, 14, room - 60)), text("text", wide - 25, y, 13, `${one.share.toFixed(2)}%`, { anchor: "end" }),
          `<rect class="text" opacity=".15" x="25" y="${y + 8}" width="${room}" height="8" rx="4"/><rect x="25" y="${y + 8}" width="${round(Math.max(8, room * one.share / 100))}" height="8" rx="4" fill="${paint(one)}"/>`,
        );
      });
      height = start + top.length * 40 + 5;
    }
    return frame({
      width: wide, height, title, sets: palette(options, { themes, roles }), body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.border_radius, 6, 0, 50),
      description: top.map((one) => `${one.name}: ${one.share.toFixed(2)}%`).join(". ") || "No public code yet",
    });
  },
};
