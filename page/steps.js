// What to do on GitHub to repair the profile.
import { changedLines, plan } from "../src/rescue.js";
import { move, ownPictures } from "../src/rewrite.js";
import { PATH } from "../src/workflow.js";
import { buttonRow, code, copyButton, difference, link } from "./copy.js";
import { details, download, el, paragraph } from "./dom.js";
import { t } from "./i18n.js";
import { pictures } from "./profile.js";
import { waitForPictures } from "./waiting.js";

const step = (...content) => el("div", { className: "step" }, ...content);
const title = (textContent) => el("h3", { textContent });

// The addresses of GitHub where the owner makes the changes.
function linksOf({ owner, repository, branch, path }) {
  const home = `https://github.com/${owner}/${repository}`;
  const place = branch.split("/").map(encodeURIComponent).join("/");
  return {
    createWorkflow: (content) =>
      `${home}/new/${place}?filename=${encodeURIComponent(PATH)}&value=${encodeURIComponent(content)}`,
    editWorkflow: `${home}/edit/${place}/${PATH}`,
    editReadme: `${home}/edit/${place}/${encodeURI(path)}`,
  };
}

function runsLink({ owner, repository }) {
  const file = PATH.split("/").at(-1);
  return link(t.runs, `https://github.com/${owner}/${repository}/actions/workflows/${file}`);
}

// The lines that only one of the two workflows has.
function compareLines(before, after) {
  const old = before.split("\n");
  const now = after.split("\n");
  return [
    ...old.filter((line) => !now.includes(line)).map((line) => ({ removed: line })),
    ...now.filter((line) => !old.includes(line)).map((line) => ({ added: line })),
  ];
}

const wholeWorkflow = (file) => details(t.wholeWorkflow, code(file, t.workflow));

// The first step: the workflow. It can be new, one that this page wrote before, or one that somebody changed by hand.
// Gives also the button that takes to GitHub, if there is something to do there.
function workflowStep({ action, file }, now, links) {
  const place = el("code", { textContent: PATH });
  if (action === "none") return { box: step(title(t.one), paragraph(t.nothingNew)) };
  if (action === "create") {
    const { button, answer } = copyButton(file, t.workflow);
    const opener = link(t.create, links.createWorkflow(file), { isMain: true });
    const content = [paragraph(t.oneText), place, wholeWorkflow(file), buttonRow(opener, button), answer];
    return { box: step(title(t.one), ...content), opener };
  }
  const isUpdate = action === "update";
  const { button, answer } = copyButton(file, isUpdate ? t.workflow : t.lines, links.editWorkflow);
  const content = isUpdate
    ? [paragraph(t.addText), place, difference(compareLines(now, file), t.workflow), wholeWorkflow(file)]
    : [paragraph(t.byHand), place, code(file, t.lines)];
  return { box: step(title(t.one), ...content, buttonRow(button), answer), opener: button };
}

function picturesStep(profile, list, opener) {
  const { button, answer } = waitForPictures(profile, list, opener);
  return step(title(t.two), paragraph(t.twoText), answer, buttonRow(button, runsLink(profile)));
}

// The new README: what changes, the whole text and the ways to take it.
function readmeParts({ readme, changes }, name, href, ...moreButtons) {
  const { button, answer } = copyButton(readme, name, href);
  return [
    difference(changedLines(changes), name),
    details(t.whole, code(readme, name)),
    buttonRow(button, ...moreButtons),
    answer,
  ];
}

function readmeStep(heading, text, result, { path }, links) {
  const save = el("button", { type: "button", textContent: t.download });
  save.onclick = () => download(result.readme, path.split("/").at(-1));
  return step(title(heading), paragraph(text), ...readmeParts(result, t.newReadme, links.editReadme, save));
}

// For who wants the original design, or no workflow. Null if no other server draws these cards.
function otherServer({ readme }, broken, others, links) {
  const result = move(readme, broken, others);
  if (!result.cards.length) return null;
  const left = broken.length - result.cards.length;
  return details(
    t.quick,
    step(
      paragraph(t.quickText),
      left ? paragraph(t.quickLeft(left)) : null,
      ...readmeParts(result, t.quickReadme, links.editReadme),
    ),
  );
}

// "now" is the text of the workflow in the repository, or null. "others" has the pieces of the README to change
// that are not cards.
export function steps(profile, broken, now, others) {
  const links = linksOf(profile);
  const result = plan(profile, broken, now, others);
  const section = el(
    "section",
    {},
    el("h2", { id: "repair", tabIndex: -1, textContent: t.steps }),
    paragraph(t.yours(profile.owner), { className: "soft" }),
  );
  if (!broken.length) {
    section.append(readmeStep(t.change, t.onlyOthers, result, profile, links));
    return section;
  }
  const { box, opener } = workflowStep(result, now, links);
  const readmeText = others.length ? t.threeOthers : t.threeText;
  const parts = [
    box,
    picturesStep(profile, result.list, opener),
    readmeStep("3. " + t.change, readmeText, result, profile, links),
    otherServer(profile, broken, others, links),
  ];
  section.append(...parts.filter(Boolean));
  return section;
}

// The cards from here that the README already shows, and if their pictures are there. Null without any.
export async function ownCards(profile) {
  const names = ownPictures(profile.readme);
  if (!names.length) return null;
  const saved = await pictures(profile);
  const missing = names.filter((name) => !saved.has(name));
  if (!missing.length) return { isComplete: true, box: step(paragraph(t.own(names.length))) };
  const box = step(paragraph(t.ownMissing(missing.join(", "))), buttonRow(runsLink(profile)));
  return { isComplete: false, box };
}
