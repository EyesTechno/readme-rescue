import assert from "node:assert/strict";
import { test } from "node:test";
import { correctAddress } from "../src/address.js";
import { edit } from "../src/edit.js";
import { corrections } from "../src/rescue.js";

const RAW = "https://raw.githubusercontent.com/devicons/devicon";
const PAGE = "https://github.com/devicons/devicon";
const CDN = "https://cdn.jsdelivr.net/gh/devicons/devicon";
const RUST = "icons/rust/rust-plain.svg";
const LOGOS = "https://www.vectorlogo.zone/logos";
const WIKIMEDIA = "https://upload.wikimedia.org/wikipedia/commons";
const THUMB = `${WIKIMEDIA}/thumb/c/c3/Python.svg`;

const assertCorrected = (pairs) => {
  for (const [before, after] of pairs) assert.equal(correctAddress(before), after, before);
};

test("an icon that Devicon took out comes from the last version that had it", () => {
  assertCorrected([
    [`${RAW}/master/${RUST}`, `${RAW}/v2.15.1/${RUST}`],
    [`${PAGE}/raw/master/${RUST}`, `${PAGE}/raw/v2.15.1/${RUST}`],
    [`${PAGE}/blob/master/${RUST}?raw=true`, `${PAGE}/blob/v2.15.1/${RUST}?raw=true`],
    [`${CDN}/${RUST}`, `${CDN}@v2.15.1/${RUST}`],
    [`${CDN}@latest/${RUST}`, `${CDN}@v2.15.1/${RUST}`],
  ]);
});
test("a small copy of Wikimedia has one of the widths that it gives, and never a wider one", () => {
  assertCorrected([
    [`${THUMB}/1024px-Python.svg.png`, `${THUMB}/960px-Python.svg.png`],
    [`${THUMB}/langes-100px-Python.svg.png`, `${THUMB}/langes-60px-Python.svg.png`],
    [`${THUMB}/15px-Python.svg.png`, `${THUMB}/20px-Python.svg.png`],
  ]);
});
test("the logo of Flask comes from its new folder", () => {
  assertCorrected([
    [`${LOGOS}/pocoo_flask/pocoo_flask-icon.svg`, `${LOGOS}/palletsprojects_flask/palletsprojects_flask-icon.svg`],
  ]);
});
test("a space after the question mark is written so that GitHub can read it", () => {
  assertCorrected([["https://a.b/c d?label=My own views", "https://a.b/c d?label=My%20own%20views"]]);
});
test("no other address is made up", () => {
  for (const address of [
    `${RAW}/master/icons/trae/trae-original.svg`,
    `${RAW}/v2.15.1/${RUST}`,
    `https://raw.githubusercontent.com/octocat/devicon/master/${RUST}`,
    `${THUMB}/960px-Python.svg.png`,
    `${WIKIMEDIA}/c/c3/Python.svg`,
    `${LOGOS}/pocoo_flask/pocoo_flask-official.svg`,
    "https://a.b/c d.png",
    "img/cat.png",
  ]) {
    assert.equal(correctAddress(address), null, address);
  }
});

test("only the address changes, in each place where the image is", () => {
  const address = `${RAW}/master/${RUST}`;
  const readme = `# Hi\r\n\r\n![Rust](${address} "Rust") <img height=9 src='${address}'> ![](https://a.b/c)\r\n`;
  const result = edit(readme, corrections(readme, address));
  assert.equal(result.readme, readme.replaceAll("/master/", "/v2.15.1/"));
  assert.equal(corrections(readme, "https://a.b/c"), null);
});
