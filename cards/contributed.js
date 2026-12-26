import { fit, frame, full, heading, number, owner, palette, possessive, round, short, text, width, yes } from "../src/svg.js";
import * as themes from "../themes/readme-stats.js";

const roles = {
  background: { option: "bg_color" }, border: { option: "border_color" },
  title: { option: "title_color", text: true }, text: { option: "text_color", text: true }, icon: { option: "icon_color", usual: "accent" },
};
// Drawn on a square of 16.
const STAR = '<path d="M8 1.6l1.9 4.1 4.5.5-3.3 3.1.9 4.4L8 11.5l-4 2.2.9-4.4L1.6 6.2l4.5-.5z"/>';

// Those with more stars go first, or those with more commits. The names decide the rest, so the order is always the same.
export function choose({ user, contributed }, options) {
  const all = yes(options.combine_all_yearly_contributions), by = options.order_by === "contributions" ? ["commits", "stars"] : ["stars", "commits"];
  // As in the original, the account's own repositories only count with all the years.
  return contributed.filter((one) => all || one.owner.toLowerCase() !== user.login.toLowerCase())
    .sort((a, b) => b[by[0]] - a[by[0]] || b[by[1]] - a[by[1]] || (`${a.owner}/${a.name}` < `${b.owner}/${b.name}` ? -1 : 1))
    .slice(0, Math.round(number(options.limit, 10, 0, 50)) || 50);
}

export default {
  id: "contributed",
  name: "Top contributed repositories",
  since: "0.2.0",
  options: ["theme", "title_color", "text_color", "icon_color", "border_color", "bg_color", "limit", "combine_all_yearly_contributions", "order_by", "hide_title", "custom_title", "hide_border", "border_radius", "line_height"],
  needs: (options) => [yes(options.combine_all_yearly_contributions) ? "contributed:all" : "contributed"],

  render(data, options) {
    const wide = 495, right = wide - 25, titled = !yes(options.hide_title), line = number(options.line_height, 28, 18, 60), top = titled ? 66 : 36;
    const rows = choose(data, options).map((one) => ({ name: `${one.owner}/${one.name}`, stars: short(one.stars), said: full(one.stars), commits: `${full(one.commits)} ${one.commits === 1 ? "commit" : "commits"}` }));
    const title = options.custom_title || `${possessive(owner(data.user))} top contributed repositories${yes(options.combine_all_yearly_contributions) ? "" : ", last year"}`, body = titled ? [heading(title, 25, 35, wide - 50)] : [];
    // The columns are as wide as their widest text.
    const [stars, commits] = ["stars", "commits"].map((key) => rows.reduce((most, one) => Math.max(most, width(one[key], 13)), 0)), star = right - stars - 22, count = star - 16;
    rows.forEach((one, i) => {
      const y = top + i * line;
      body.push(
        text("text", 25, y, 14, fit(one.name, 14, count - commits - 16 - 25, true), { bold: true }), text("text", count, y, 13, one.commits, { anchor: "end" }),
        `<g class="icon-line" fill="none" stroke-width="1.5" transform="translate(${round(star)} ${round(y - 12.5)})">${STAR}</g>`, text("text", right, y, 13, one.stars, { anchor: "end" }),
      );
    });
    const none = yes(options.combine_all_yearly_contributions) ? "No commits in public repositories yet" : "No commits in repositories of other people in the last year";
    if (!rows.length) body.push(text("text", 25, top, 14, none));
    return frame({
      width: wide, height: Math.round(top + Math.max(0, rows.length - 1) * line + 24), title, sets: palette(options, { themes, roles }), body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.border_radius, 6, 0, 50),
      description: rows.map((one) => `${one.name}: ${one.commits}, ${one.said} stars`).join(". ") || none,
    });
  },
};
