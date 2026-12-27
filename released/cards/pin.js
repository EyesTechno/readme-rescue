import { color, hex } from "../src/color.js";
import { icon } from "../src/icons.js";
import { fit, width } from "../src/measure.js";
import { round, short } from "../src/numbers.js";
import { number, yes } from "../src/options.js";
import { palette } from "../src/palette.js";
import { MARGIN, boxOptions, iconRole, roles as shared } from "../src/readme-stats-card.js";
import { frame, heading, text } from "../src/svg.js";
import * as themes from "../themes/readme-stats.js";

const roles = { ...shared, ...iconRole };

const WIDTH = 400;
const RIGHT = WIDTH - MARGIN;
const MOST_LINES = 3;
const LINE_HEIGHT = 18;
const FIRST_LINE = 62;
const GAP = 20;
const GREY = "858585";

// Breaks a text in lines. A word that does not fit in one, as in Chinese or Japanese, is broken too.
export function wrap(value, size, room, most) {
  const lines = [""];
  const addToLast = (more) => {
    lines[lines.length - 1] += more;
  };
  const fits = (text) => width(text, size) <= room;
  const addLetters = (text) => {
    for (const letter of text) {
      if (fits(lines.at(-1) + letter)) addToLast(letter);
      else lines.push(letter);
    }
  };

  for (const word of value.split(/\s+/).filter(Boolean)) {
    const spaced = (lines.at(-1) ? " " : "") + word;
    if (fits(lines.at(-1) + spaced)) addToLast(spaced);
    else if (fits(word)) lines.push(word);
    else addLetters(spaced);
  }
  if (lines.length <= most) return lines;
  const rest = lines.slice(most - 1).join(" ");
  return [...lines.slice(0, most - 1), fit(rest, size, room)];
}

function stateOf({ archived, template }) {
  if (archived) return "Archived";
  return template ? "Template" : "";
}

function drawBadge(state, wide) {
  const box = `x="${round(RIGHT - wide)}" y="19.5" width="${round(wide)}" height="20" rx="10"`;
  return [
    `<rect class="text-line" fill="none" opacity=".5" ${box}/>`,
    text("text", RIGHT - wide / 2, 33.5, 11, state, { anchor: "middle" }),
  ];
}

// The language, the stars and the forks, one after another.
function drawNumbers({ language, stars, forks }, y) {
  const body = [];
  let x = MARGIN;
  if (language) {
    const name = fit(language.name, 12, 170);
    const fill = hex(color(language.color) || color(GREY));
    body.push(`<circle cx="${x + 6}" cy="${y - 4}" r="6" fill="${fill}"/>`, text("text", x + 18, y, 12, name));
    x += 18 + width(name, 12) + GAP;
  }
  for (const [drawing, count] of [
    ["star", stars],
    ["fork", forks],
  ]) {
    const value = short(count);
    body.push(icon(drawing, x, y - 12, 15), text("text", x + 20, y, 12, value));
    x += 20 + width(value, 12) + GAP;
  }
  return body;
}

export default {
  id: "pin",
  name: "Repository",
  options: [
    "repo",
    "theme",
    "title_color",
    "text_color",
    "icon_color",
    "border_color",
    "bg_color",
    "show_owner",
    "description_lines_count",
    "hide_border",
    "border_radius",
  ],
  needs: ({ repo = "" }) => [`repository:${repo}`],

  render({ repository }, options) {
    const { language, stars, forks } = repository;
    const name = repository.name || options.repo || "repository";
    const title = yes(options.show_owner) ? `${repository.owner}/${name}` : name;
    const description = repository.description || "No description";
    const state = stateOf(repository);
    const badge = state ? width(state, 11) + 18 : 0;

    // With a fixed number of lines, the card is as tall with a short description.
    const fixedLines = Math.round(number(options.description_lines_count, 0, 0, MOST_LINES));
    const lines = wrap(description, 13, RIGHT - MARGIN, fixedLines || MOST_LINES);
    const numbersY = FIRST_LINE + (fixedLines || lines.length) * LINE_HEIGHT + 12;

    const body = [
      icon("book", MARGIN, 21, 16),
      heading(title, 49, 35, RIGHT - 49 - (badge && badge + 10)),
      ...(state ? drawBadge(state, badge) : []),
      ...lines.map((line, i) => text("text", MARGIN, FIRST_LINE + i * LINE_HEIGHT, 13, line)),
      ...drawNumbers(repository, numbersY),
    ];
    const said = [description, language && `Language: ${language.name}`, `Stars: ${stars}`, `Forks: ${forks}`, state];
    return frame({
      width: WIDTH,
      height: numbersY + 20,
      title,
      sets: palette(options, { themes, roles }),
      body,
      description: said.filter(Boolean).join(". "),
      ...boxOptions(options),
    });
  },
};
