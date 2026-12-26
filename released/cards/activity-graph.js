import { format, isDate, today, until } from "../src/days.js";
import { frame, full, heading, no, number, owner, palette, possessive, round, short, text, yes } from "../src/svg.js";
import * as themes from "../themes/activity-graph.js";

const roles = {
  background: { option: "bg_color" }, border: { option: "border_color" },
  title: { option: "title_color", text: true }, text: { option: "color", text: true },
  line: { option: "line", usual: "ring" }, point: { option: "point", usual: "accent" }, area: { option: "area_color", usual: "ring" },
};

// The size of the picture on the screen, not the one of the screen. On a phone, the texts of a graph this wide would be tiny.
const SMALL = "@media(max-width:600px){.axis{font-size:30px}.side{transform:translateY(4px)}.many{display:none}}@media(min-width:600.02px){.few{display:none}}";

// Round steps, never less than 1 because there are no half contributions.
export function scale(most) {
  const rough = Math.max(1, most / 5), size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((times) => times * size).find((one) => one >= rough);
  return { step, top: Math.max(step, Math.ceil(most / step) * step) };
}

// The days to draw: between two dates, or the last ones. Today only counts once there is something in it.
export function pick({ user, years }, options, now) {
  const last = today(now), { from, to } = options;
  if (isDate(from) && isDate(to) && from < to && to <= last) return until(years.flatMap((one) => one.days), last).filter(({ date }) => date >= from && date <= to);
  const days = until(user.days, last);
  if (days.at(-1)?.count === 0) days.pop();
  return days.slice(-Math.round(number(options.days, 31, 2, 90)));
}

export default {
  id: "activity-graph",
  name: "Activity graph",
  options: ["theme", "bg_color", "border_color", "color", "title_color", "line", "point", "area", "area_color", "hide_border", "hide_title", "custom_title", "radius", "height", "days", "from", "to", "grid"],
  needs: ({ from, to }) => (isDate(from) && isDate(to) ? ["years"] : []),

  render(data, options, { now }) {
    const days = pick(data, options, now), title = options.custom_title || `${possessive(owner(data.user))} contribution graph`, titled = !yes(options.hide_title);
    const wide = 1200, height = Math.round(number(options.height, 420, 200, 600)), left = 90, right = wide - 40, top = titled ? 80 : 40, bottom = height - 70;
    const most = days.reduce((high, day) => Math.max(high, day.count), 0), axis = scale(most), grid = !no(options.grid);
    const x = (i) => round(left + (right - left) * (days.length > 1 ? i / (days.length - 1) : 0.5)), y = (count) => round(bottom - (bottom - top) * count / axis.top);
    const body = titled ? [heading(title, left, 45, right - left, 26)] : [];
    for (let count = 0; count <= axis.top; count += axis.step) {
      if (grid || !count) body.push(`<path class="text-line" opacity="${count ? ".15" : ".4"}" d="M${left} ${y(count)}H${right}"/>`);
      // Only the numbers with room, in a graph that is not tall.
      for (const [room, also] of [[22, "many"], [34, "few"]]) {
        const every = Math.ceil(room * axis.top / (bottom - top) / axis.step) * axis.step;
        if (count % every === 0) body.push(text("text", left - 14, y(count) + 6, 18, short(count), { anchor: "end", also: `axis side ${also}` }));
      }
    }
    // Two sets of dates: up to 16, or up to 6 with bigger letters.
    for (const [most, also, under] of [[16, "axis many", 30], [6, "axis few", 40]]) {
      const every = Math.ceil(days.length / most);
      days.forEach(({ date }, i) => { if ((days.length - 1 - i) % every === 0) body.push(text("text", x(i), bottom + under, 18, format(date, i < every || date.slice(8) <= String(every).padStart(2, "0") ? "M j" : "j", date), { anchor: "middle", also })); });
    }
    if (days.length) {
      const points = days.map((day, i) => `${x(i)} ${y(day.count)}`);
      if (yes(options.area)) body.push(`<path class="area" opacity=".2" d="M${x(0)} ${bottom}L${points.join("L")}V${bottom}z"/>`);
      body.push(`<path class="line-line" fill="none" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" d="M${points.join("L")}"/>`, `<g class="point">${days.map((day, i) => `<circle cx="${x(i)}" cy="${y(day.count)}" r="${days.length > 45 ? 3 : 5}"/>`).join("")}</g>`);
    }
    return frame({
      width: wide, height, title, sets: palette({ title_color: options.color, ...options }, { themes, roles }), body: body.join("\n"),
      border: !yes(options.hide_border), radius: number(options.radius, 6, 0, 16),
      css: SMALL,
      description: days.length ? `${full(days.reduce((sum, day) => sum + day.count, 0))} contributions from ${format(days[0].date, "M j, Y", days[0].date)} to ${format(days.at(-1).date, "M j, Y", days[0].date)}. The most in a day: ${full(most)}.` : "No contributions",
    });
  },
};
