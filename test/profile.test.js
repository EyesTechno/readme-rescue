import assert from "node:assert/strict";
import { test } from "node:test";
import { shownImages } from "../src/profile.js";
import { removals } from "../src/rescue.js";

const PLACE = { owner: "octocat", repository: "octocat", branch: "main", path: "docs/README.md" };
const FILES = "https://github.com/octocat/octocat/raw/main";
const addresses = (shown, place = PLACE) => Object.fromEntries(shownImages([{ source: false, shown }], place));

test("a file of the repository is looked for where the README says", () => {
  assert.deepEqual(addresses("img/cat.png"), { "img/cat.png": `${FILES}/docs/img/cat.png` });
  assert.deepEqual(addresses("../cat.png"), { "../cat.png": `${FILES}/cat.png` });
  assert.deepEqual(addresses("/img/cat.png"), { "/img/cat.png": `${FILES}/img/cat.png` });
});
test("a file is not looked for if nobody knows its repository, or if it is not one", () => {
  assert.deepEqual(addresses("img/cat.png", null), {});
  for (const shown of ["data:image/png;base64,AAAA", "//example.com/cat.png", "", "../profile-cards/stats.svg"]) {
    assert.deepEqual(addresses(shown), {}, shown);
  }
});
test("the files that GitHub shows without its proxy are looked at", () => {
  const snake = "https://github.com/octocat/octocat/raw/output/snake.svg";
  assert.deepEqual(addresses(snake), { [snake]: snake });
  // The address of these is only good for five minutes.
  assert.deepEqual(addresses("https://private-user-images.githubusercontent.com/1/2.png?jwt=x"), {});
});

test("a broken file can be taken out, also if the README has the address of its page", () => {
  const page = "https://github.com/octocat/octocat/blob/main/cat.png";
  const [piece] = removals(`# Hi\n\n![](${page})\n`, `${FILES}/cat.png`);
  assert.deepEqual([piece.start, piece.remove], [6, true]);
  assert.equal(removals('# Hi\n\n<img src="./img/cat.png">\n', "./img/cat.png").length, 1);
  assert.equal(removals("# Hi\n\n![a cat](img/cat.png)\n", "img/cat.png").length, 1);
});
