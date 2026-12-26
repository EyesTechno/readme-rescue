import assert from "node:assert/strict";
import { test } from "node:test";
import { edit, removal } from "../src/edit.js";
import { findImages } from "../src/images.js";

const X = "https://a.b/x";
const without = (text) => {
  const pieces = findImages(text)
    .filter((one) => one.url === X)
    .map((one) => removal(text, one));
  assert.ok(pieces.length);
  return pieces.every(Boolean) ? edit(text, pieces).readme : null;
};

for (const [name, before, after] of [
  ["Markdown", `a ![x [y]](${X} "t") b`, "a  b"],
  ["in angle brackets", `a ![](<${X}>)`, "a "],
  ["HTML", `a <img width="3" src='${X}' alt="a > b"/> b`, "a  b"],
  ["with its link", `a [![x](${X})](https://c.d "t") b`, "a  b"],
  ["with its HTML link", `a <a href="https://c.d"> <img src="${X}"> </a> b`, "a  b"],
  ["Markdown in an HTML link", `<a href="c">![](${X})</a>b`, "b"],
  ["a link with more in it", `[![](${X}) text](https://c.d)`, "[ text](https://c.d)"],
  [
    "the only one in its line",
    `<p align="center">\r\n  <img src="${X}">\r\n  <b>a</b>\r\n</p>`,
    `<p align="center">\r\n  <b>a</b>\r\n</p>`,
  ],
  ["over several lines", `<p>\n  <a href="c">\n    <img\n      src="${X}"\n    />\n  </a>\n</p>`, "<p>\n</p>"],
  ["a title with nothing else", `a\n\n## ![](${X})\n\nb`, "a\n\n\nb"],
  ["twice in a line", `a\n![](${X}) ![](${X})\nb`, "a\nb"],
  ["with its line break", `# a\n![](${X})<br/>\n![](https://a.b/y)<br/>`, "# a\n![](https://a.b/y)<br/>"],
  ["the last line", `a\n![](${X})`, "a\n"],
  ["with many spaces after it", `![](${X})     ![](https://a.b/y)`, "![](https://a.b/y)"],
  ["below a text, with a tag after it", `a\n![](${X})\n<br>\n**b**`, "a\n<br>\n**b**"],
  ["above a comment", `![](https://a.b/y)\n![](${X})\n<!-- c -->\nb`, "![](https://a.b/y)\n<!-- c -->\nb"],
  ["between tags", `<img src="${X}">\n<img src="https://a.b/y">\n`, `<img src="https://a.b/y">\n`],
  ["next to another", `![](${X}) ![](https://a.b/y)`, " ![](https://a.b/y)"],
]) {
  test(`takes an image out: ${name}`, () => assert.equal(without(before), after));
}

for (const [name, text] of [
  ["in a picture", `<picture><source srcset="https://a.b/y"><img src="${X}"></picture>`],
  ["a source", `<picture><source srcset="${X}"><img src="https://a.b/y"></picture>`],
  ["by its name", `![a][b]\n\n[b]: ${X}`],
  ["a link by its name", `[![](${X})][b]\n\n[b]: https://c.d`],
  ["before a tag", `![](${X}) <b>a</b>`],
  ["over several lines with more in them", `a <img\nsrc="${X}"> b`],
  ["above a line that would make a title", `text\n![](${X})\n---`],
  ["above a tag that would turn the Markdown below into text", `a\n\n![](${X})\n</br>\n![b](https://a.b/y)`],
  ["the same, with another image above", `![](https://a.b/z)\n![](${X})\n<br>\n**b**`],
  ["above a line that would be code", `![](${X})\n    ![b](https://a.b/y)`],
  [
    "a tag that keeps the ones below in their <p>",
    `<p align="center">\n\n<img src="${X}">\n<a href="c"><img src="https://a.b/y"></a>\n</p>`,
  ],
  ["with a closing tag that would be alone", `<img src="${X}"></a>\n**b**`],
  ["the only one in bold", `a **![](${X})** b`],
  ["in a list that would make a title", `text\n- ![](${X})\n- b`],
]) {
  test(`leaves an image that it cannot take out safely: ${name}`, () => assert.equal(without(text), null));
}

test("edits in the same line go together, and the changes say which lines", () => {
  const text = "one\r\nab cd\r\nñ 😀\r\nend";
  const { readme, changes } = edit(text, [
    { start: 8, end: 10, text: "X" },
    { start: 5, end: 7, text: "Y" },
    { start: 12, end: 13, text: "n" },
  ]);
  assert.equal(readme, "one\r\nY X\r\nn 😀\r\nend");
  assert.deepEqual(changes, [
    { before: "ab cd\r\n", after: "Y X\r\n" },
    { before: "ñ 😀\r\n", after: "n 😀\r\n" },
  ]);
  assert.equal(edit(text, []).readme, text);
});
