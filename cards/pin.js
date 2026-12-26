import { color, hex } from "../src/color.js";
import { fit, frame, heading, number, palette, round, short, text, width, yes } from "../src/svg.js";
import * as themes from "../themes/readme-stats.js";

const roles = {
  background: { option: "bg_color" }, border: { option: "border_color" },
  title: { option: "title_color", text: true }, text: { option: "text_color", text: true }, icon: { option: "icon_color", usual: "accent" },
};
// Drawn on a square of 16.
const BOOK = '<path d="M3 12.5V3.5Q3 2 4.5 2H13v12H4.5Q3 14 3 12.5T4.5 11H13M6 5h4"/>';
const STAR = '<path d="M8 1.6l1.9 4.1 4.5.5-3.3 3.1.9 4.4L8 11.5l-4 2.2.9-4.4L1.6 6.2l4.5-.5z"/>';
const FORK = '<circle cx="4" cy="3.5" r="2"/><circle cx="12" cy="3.5" r="2"/><circle cx="8" cy="12.5" r="2"/><path d="M4 5.5Q4 8 8 8t4-2.5M8 8v2.5"/>';
const icon = (drawing, x, y, size = 16) => `<g class="icon-line" fill="none" stroke-width="1.5" transform="translate(${round(x)} ${y}) scale(${size / 16})">${drawing}</g>`;

// Breaks a text in lines. A word that does not fit in one, as in Chinese or Japanese, is broken too.
export function wrap(value, size, room, most) {
  const lines = [""];
  for (const word of value.split(/\s+/).filter(Boolean)) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (width(next, size) <= room) { lines[lines.length - 1] = next; continue; }
    if (width(word, size) <= room) { lines.push(word); continue; }
    for (const letter of (lines.at(-1) ? " " : "") + word) {
      if (width(lines.at(-1) + letter, size) > room) lines.push(letter);
      else lines[lines.length - 1] += letter;
    }
  }
  return lines.length > most ? [...lines.slice(0, most - 1), fit(lines.slice(most - 1).join(" "), size, room)] : lines;
}

export default {
  id: "pin",
  name: "Repository",
  since: "0.2.0",
  options: ["repo", "theme", "title_color", "text_color", "icon_color", "border_color", "bg_color", "show_owner", "description_lines_count", "hide_border", "border_radius"],
  needs: ({ repo = "" }) => [`repository:${repo}`],

  render({ repository }, options) {
    const { description, language, stars, forks } = repository, name = repository.name || options.repo || "repository";
    const title = yes(options.show_owner) ? `${repository.owner}/${name}` : name, state = repository.archived ? "Archived" : repository.template ? "Template" : "";
    const wide = 400, right = wide - 25, badge = state ? width(state, 11) + 18 : 0;
    const count = Math.round(number(options.description_lines_count, 0, 0, 3)), lines = wrap(description || "No description", 13, right - 25, count || 3), rows = count || lines.length;
    const body = [icon(BOOK, 25, 21), heading(title, 49, 35, right - 49 - (badge && badge + 10))];
    if (state) body.push(`<rect class="text-line" fill="none" opacity=".5" x="${round(right - badge)}" y="19.5" width="${round(badge)}" height="20" rx="10"/>`, text("text", right - badge / 2, 33.5, 11, state, { anchor: "middle" }));
    lines.forEach((line, i) => body.push(text("text", 25, 62 + i * 18, 13, line)));

    const y = 62 + rows * 18 + 12;
    let x = 25;
    if (language) {
      const shown = fit(language.name, 12, 170);
      body.push(`<circle cx="${x + 6}" cy="${y - 4}" r="6" fill="${hex(color(language.color) || color("858585"))}"/>`, text("text", x + 18, y, 12, shown));
      x += 18 + width(shown, 12) + 20;
    }
    for (const [drawing, value] of [[STAR, stars], [FORK, forks]]) {
      body.push(icon(drawing, x, y - 12, 15), text("text", x + 20, y, 12, short(value)));
      x += 20 + width(short(value), 12) + 20;
    }
    return frame({
      width: wide, height: y + 20, title, sets: palette(options, { themes, roles }), body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.border_radius, 6, 0, 50),
      description: [description || "No description", language && `Language: ${language.name}`, `Stars: ${stars}`, `Forks: ${forks}`, state].filter(Boolean).join(". "),
    });
  },
};
