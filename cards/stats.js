import { rank } from "../src/rank.js";
import { fit, frame, full, heading, list, no, number, owner, palette, possessive, round, short, text, width, yes } from "../src/svg.js";
import * as themes from "../themes/readme-stats.js";

const roles = {
  background: { option: "bg_color" }, border: { option: "border_color" },
  title: { option: "title_color", text: true }, text: { option: "text_color", text: true },
  icon: { option: "icon_color", usual: "accent" }, ring: { option: "ring_color" },
};

// Drawn on a square of 16.
const ICONS = {
  stars: '<path d="M8 1.6l1.9 4.1 4.5.5-3.3 3.1.9 4.4L8 11.5l-4 2.2.9-4.4L1.6 6.2l4.5-.5z"/>',
  commits: '<circle cx="8" cy="8" r="3"/><path d="M1 8h4M11 8h4"/>',
  prs: '<circle cx="4" cy="3.5" r="2"/><circle cx="4" cy="12.5" r="2"/><circle cx="12" cy="12.5" r="2"/><path d="M4 5.5v5M12 10.5V6q0-2.5-2.5-2.5H8"/>',
  merged: '<circle cx="4" cy="3.5" r="2"/><circle cx="4" cy="12.5" r="2"/><circle cx="12" cy="8" r="2"/><path d="M4 5.5v5M4 5.5Q5 8 10 8"/>',
  reviews: '<path d="M2 3h12v8H7l-3 3v-3H2zM5 7l2 2 4-4"/>',
  issues: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="1"/>',
  discussions: '<path d="M2 2.5h9v6H6l-2 2v-2H2zM13 6h1v6h-1v2l-2-2H8"/>',
  contribs: '<rect x="2.5" y="2" width="11" height="12" rx="1.5"/><path d="M5.5 2v12M8 5h3"/>',
};

export default {
  id: "stats",
  name: "Stats",
  options: ["theme", "title_color", "text_color", "icon_color", "border_color", "ring_color", "bg_color", "hide_border", "hide_title", "custom_title", "hide_rank", "rank_icon", "hide", "show", "show_icons", "include_all_commits", "commits_year", "exclude_repo", "border_radius", "card_width", "line_height", "number_format", "number_precision", "text_bold"],
  // "github" was its logo in the ring, and that is not ours to draw.
  accepts: (name, value) => name !== "rank_icon" || ["default", "percentile"].includes(value),
  needs: (options) => (yes(options.include_all_commits) || options.commits_year ? ["repositories", "years"] : ["repositories"]),

  render({ user, repositories, years }, options) {
    const excluded = list(options.exclude_repo), all = yes(options.include_all_commits), year = /^\d{4}$/.test(options.commits_year ?? "") ? Number(options.commits_year) : 0;
    const stars = repositories.filter((one) => !excluded.includes(one.name)).reduce((sum, one) => sum + one.stars, 0);
    const commits = year ? years.find((one) => one.year === year)?.commits ?? 0 : all ? years.reduce((sum, one) => sum + one.commits, 0) : user.commits;
    const extra = list(options.show), hidden = list(options.hide);
    const rows = [
      ["stars", "Total stars", stars],
      ["commits", year ? `Commits in ${year}` : all ? "Total commits" : "Commits, last year", commits],
      ["prs", "Pull requests", user.pullRequests],
      extra.includes("prs_merged") && ["prs_merged", "Merged pull requests", user.merged, "merged"],
      extra.includes("prs_merged_percentage") && ["prs_merged_percentage", "Merged", user.pullRequests ? `${round(user.merged / user.pullRequests * 100)}%` : "0%", "merged"],
      extra.includes("reviews") && ["reviews", "Reviews, last year", user.reviews],
      ["issues", "Issues", user.issues],
      extra.includes("discussions_started") && ["discussions_started", "Discussions started", user.discussions, "discussions"],
      extra.includes("discussions_answered") && ["discussions_answered", "Discussions answered", user.answers, "discussions"],
      ["contribs", "Contributed to, last year", user.contributedTo],
    ].filter((row) => row && !hidden.includes(row[0]));

    const icons = yes(options.show_icons), ring = !yes(options.hide_rank), titled = !yes(options.hide_title);
    const line = number(options.line_height, 25, 18, 60), top = titled ? 66 : 36, bold = !no(options.text_bold);
    const wide = Math.round(number(options.card_width, ring ? 450 : 320, ring ? 340 : 280, 1200)), height = Math.round(Math.max(top + rows.length * line + 4, ring ? (titled ? 150 : 120) : 0));
    const title = options.custom_title || `${possessive(owner(user))} GitHub stats`, right = ring ? wide - 150 : wide - 25;
    const inTop = options.rank_icon === "percentile", { level, top: percent } = rank({ commits, pullRequests: user.pullRequests, issues: user.issues, reviews: user.reviews, stars, followers: user.followers }, all);
    const digits = /^[0-9]+$/.test(options.number_precision ?? "") ? Math.min(2, Number(options.number_precision)) : undefined;
    const shown = (value) => (typeof value === "string" ? value : options.number_format === "long" ? full(value) : short(value, digits));

    const body = rows.map(([id, label, value, icon = id], i) => {
      const y = top + i * line, left = icons ? 50 : 25;
      return (icons ? `<g class="icon-line" fill="none" stroke-width="1.5" transform="translate(25 ${round(y - 12.5)})">${ICONS[icon]}</g>` : "") +
        text("text", left, y, 14, fit(label, 14, right - left - width(shown(value), 14, true) - 8, bold), { bold }) + text("text", right, y, 14, shown(value), { bold: true, anchor: "end" });
    });
    if (titled) body.unshift(heading(title, 25, 35, wide - 50));
    if (ring) {
      const x = wide - 72, y = height / 2 + (titled ? 10 : 0), around = 2 * Math.PI * 40;
      body.push(`<g fill="none" stroke-width="6" class="ring-line"><circle cx="${x}" cy="${y}" r="40" opacity=".2"/><circle cx="${x}" cy="${y}" r="40" stroke-linecap="round" stroke-dasharray="${round(around * (100 - percent) / 100)} ${round(around)}" transform="rotate(-90 ${x} ${y})"/></g>`, ...(inTop
        ? [text("text", x, y - 8, 12, "Top", { anchor: "middle" }), text("text", x, y + 13, 18, `${percent.toFixed(1)}%`, { bold: true, anchor: "middle" })]
        : [text("text", x, y + 9, 26, level, { bold: true, anchor: "middle" })]));
    }
    return frame({
      width: wide, height, title, sets: palette(options, { themes, roles }), body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.border_radius, 6, 0, 50),
      description: [...rows.map(([, label, value]) => `${label}: ${typeof value === "string" ? value : full(value)}`), ring && (inTop ? `Rank: top ${percent.toFixed(1)}%` : `Rank: ${level}`)].filter(Boolean).join(". "),
    });
  },
};
