import { behind, color, contrast, hex } from "../src/color.js";
import { languageColor } from "../src/language-colors.js";
import { fit, frame, full, heading, list, number, palette, round, text, width, yes } from "../src/svg.js";
import * as themes from "../themes/readme-stats.js";

const roles = {
  background: { option: "bg_color" }, border: { option: "border_color" },
  title: { option: "title_color", text: true }, text: { option: "text_color", text: true },
};
const RANGES = { last_7_days: "last 7 days", last_30_days: "last 30 days", last_6_months: "last 6 months", last_year: "last year" };
const own = (name) => color(languageColor(name) ?? "858585");

export function time(seconds) {
  const minutes = Math.floor(seconds / 60), hours = Math.floor(minutes / 60);
  return [hours && `${full(hours)} h`, (minutes % 60 || !hours) && `${minutes % 60} min`].filter(Boolean).join(" ");
}
// The languages with a minute or more. The shares are of the ones shown.
export function languages({ languages: all }, options) {
  const hidden = list(options.hide).map((name) => name.toLowerCase());
  const top = all.filter((one) => one.seconds >= 60 && !hidden.includes(one.name.trim().toLowerCase())).sort((a, b) => b.seconds - a.seconds || (a.name < b.name ? -1 : 1)).slice(0, number(options.langs_count, 10, 1, 50));
  const total = top.reduce((sum, one) => sum + one.seconds, 0);
  return top.map((one) => ({ ...one, share: one.seconds / total * 100 }));
}

export default {
  id: "wakatime",
  name: "WakaTime",
  since: "0.2.0",
  options: ["theme", "title_color", "text_color", "border_color", "bg_color", "layout", "langs_count", "hide", "display_format", "hide_progress", "hide_title", "custom_title", "hide_border", "border_radius", "card_width", "line_height"],
  layouts: ["normal", "compact"],
  needs: () => ["wakatime"],

  render({ wakatime }, options) {
    const sets = palette(options, { themes, roles }), under = sets.flatMap((set) => behind(set.background.stops));
    // A colour that is almost the one behind it gets a thin line around.
    const paint = (one) => `fill="${hex(own(one.name))}"${under.some((back) => contrast(own(one.name), back) < 1.3) ? ' class="text-line" stroke-opacity=".55"' : ""}`;
    const top = languages(wakatime, options), titled = !yes(options.hide_title), compact = options.layout === "compact", bars = !yes(options.hide_progress);
    const wide = Math.round(number(options.card_width, 495, compact ? 400 : 300, 1200)), room = wide - 50, start = titled ? 55 : 25;
    const title = options.custom_title || `WakaTime, ${RANGES[wakatime.range] ?? (wakatime.since || "all time")}`, said = (one) => (options.display_format === "percent" ? `${one.share.toFixed(2)}%` : time(one.seconds));
    const body = titled ? [heading(title, 25, 35, room)] : [], none = wakatime.visible ? "No coding activity in this time" : "The languages are not public on WakaTime";
    let height;
    if (!top.length) {
      body.push(text("text", 25, start + 12, 14, none));
      height = start + 35;
    } else if (compact) {
      let x = 25;
      if (bars) body.push(`<clipPath id="bar"><rect x="25" y="${start}" width="${room}" height="8" rx="4"/></clipPath><g clip-path="url(#bar)">${top.map((one) => {
        const from = x;
        x += room * one.share / 100;
        return `<rect x="${round(from)}" y="${start}" width="${round(x - from)}" height="8" fill="${hex(own(one.name))}"/>`;
      }).join("")}</g>`, `<rect class="text-line" stroke-opacity=".3" fill="none" x="25" y="${start}" width="${room}" height="8" rx="4"/>`);
      const first = start + (bars ? 32 : 10), column = room / 2;
      top.forEach((one, i) => {
        const left = 25 + (i % 2) * column, y = first + Math.floor(i / 2) * 25;
        body.push(`<circle cx="${round(left + 5)}" cy="${y - 4}" r="5" ${paint(one)}/>`, text("text", left + 16, y, 12, `${fit(one.name, 12, column - 30 - width(` ${said(one)}`, 12))} ${said(one)}`));
      });
      height = first + Math.ceil(top.length / 2) * 25 - 5;
    } else {
      // Name, bar and time, in columns as wide as their widest text.
      const line = number(options.line_height, 28, 18, 60), widest = (texts, most) => Math.min(most, texts.reduce((high, one) => Math.max(high, width(one, 14, true)), 0));
      const times = widest(top.map(said), room / 2), names = widest(top.map((one) => one.name), bars ? room * 0.35 : room - times - 15), from = 25 + names + 15, long = wide - 25 - times - 15 - from;
      top.forEach((one, i) => {
        const y = start + 12 + i * line;
        body.push(text("text", 25, y, 14, fit(one.name, 14, names, true), { bold: true }), text("text", wide - 25, y, 14, said(one), { anchor: "end" }));
        if (bars) body.push(`<rect class="text" opacity=".15" x="${round(from)}" y="${y - 9}" width="${round(long)}" height="8" rx="4"/><rect x="${round(from)}" y="${y - 9}" width="${round(Math.max(8, long * one.share / 100))}" height="8" rx="4" ${paint(one)}/>`);
      });
      height = start + 12 + (top.length - 1) * line + 24;
    }
    return frame({
      width: wide, height: Math.round(height), title, sets, body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.border_radius, 6, 0, 50),
      description: top.map((one) => `${one.name}: ${time(one.seconds)}, ${one.share.toFixed(2)}%`).join(". ") || none,
    });
  },
};
