import assert from "node:assert/strict";
import { test } from "node:test";
import { behind, color, contrast, hex, legible } from "../src/color.js";
import { fit, width } from "../src/measure.js";
import { bytes, short } from "../src/numbers.js";
import { background, palette } from "../src/palette.js";
import * as activity from "../themes/activity-graph.js";
import * as stats from "../themes/readme-stats.js";
import * as streak from "../themes/streak.js";
import * as trophies from "../themes/trophies.js";

const roles = {
  background: { option: "bg_color" },
  border: { option: "border_color" },
  title: { option: "title_color", text: true, usual: "title" },
  text: { option: "text_color", text: true, theme: "text" },
  dates: { option: "x", usual: "muted", text: true },
};

test("reads colours and refuses the rest", () => {
  assert.deepEqual(color("#fff"), [255, 255, 255, 1]);
  assert.equal(hex(color("0a0b0c")), "#0a0b0c");
  assert.equal(color("0000")[3], 0);
  for (const bad of ["", "red;", "12345", null, "url(#a)", "#ggg"]) assert.equal(color(bad), null);
  assert.equal(background("35,fff,000").stops.length, 2);
  for (const bad of ["35,fff", "a,fff,000", "35,fff,<b>"]) assert.equal(background(bad), null);
});
test("a gradient with a colour in the place of its angle is not turned, where the angle is optional", () => {
  const colors = "00008b,4b0082,2e0854";
  assert.deepEqual(background(colors, { isAngleOptional: true }), background("0,4b0082,2e0854"));
  assert.equal(background(colors), null);
});

// How much a text has to stand out. With two backgrounds behind, no colour reaches 4.5 on both, and a gradient can
// have both light and dark ends.
function leastContrast({ stops }) {
  if (stops.length > 1) return 1.9;
  const isClear = stops.some(([, , , opacity]) => opacity <= 0.95);
  return isClear ? 4.2 : 4.5;
}

function assertLegible(set, theme) {
  const least = leastContrast(set.background);
  for (const role of ["title", "text", "dates"]) {
    for (const under of behind(set.background.stops)) {
      const reached = contrast(set[role], under);
      assert.ok(reached >= least, `${theme} ${role} ${reached}`);
    }
  }
}

for (const [name, themes] of Object.entries({ stats, streak, trophies, activity })) {
  test(`every theme of ${name} can be read`, () => {
    for (const [theme, values] of Object.entries(themes.themes)) {
      assert.equal(values.split(" ").length, themes.roles.length, theme);
      for (const set of palette({ theme }, { themes, roles })) assertLegible(set, theme);
    }
  });
}

test("the usual colours can be read in light and in dark", () => {
  const sets = palette({}, { themes: stats, roles });
  assert.equal(sets.length, 2);
  for (const set of sets)
    for (const role of ["title", "text", "dates"]) assert.ok(contrast(set[role], set.background.stops[0]) >= 4.5);
});
test("a colour that is already fine is not changed", () =>
  assert.equal(hex(legible(color("fe428e"), [color("141321")], 4.5)), "#fe428e"));
test("a white title on white becomes one that can be read", () => {
  const [set] = palette({ bg_color: "ffffff", title_color: "ffffff" }, { themes: stats, roles });
  assert.ok(contrast(set.title, color("ffffff")) >= 4.5);
});
test("short numbers never go over the real one", () =>
  assert.deepEqual(
    [999, 1000, 1999, 999999, 1250000].map((one) => short(one)),
    ["999", "1k", "1.9k", "999.9k", "1.2M"],
  ));
test("sizes go from bytes to terabytes, and never over the real one", () =>
  assert.deepEqual([1, 1023, 1024, 1536, 1048575, 1048576, 5e9, 2 ** 52].map(bytes), [
    "1 B",
    "1023 B",
    "1.0 KB",
    "1.5 KB",
    "1023.9 KB",
    "1.0 MB",
    "4.6 GB",
    "4096.0 TB",
  ]));
test("cuts what does not fit without breaking a letter", () => {
  assert.equal(fit("short", 14, 200), "short");
  const cut = fit("😀".repeat(50), 14, 100);
  assert.ok(width(cut, 14) <= 100 && /^(😀)+…$/u.test(cut));
});
test("a theme with the name of something that every object has is an unknown theme", () => {
  for (const theme of ["constructor", "__proto__", "unknown"]) {
    assert.deepEqual(palette({ theme }, { themes: stats, roles }), palette({}, { themes: stats, roles }), theme);
  }
});
test("what is transparent stays hidden", () => {
  const [set] = palette({ bg_color: "ffffff", title_color: "0000", text_color: "ffffff00" }, { themes: stats, roles });
  assert.deepEqual([set.title[3], set.text[3], set.dates[3]], [0, 0, 1]);
});
