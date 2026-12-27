// Looks for the new pictures, so nobody changes the README before they are there.
import { el } from "./dom.js";
import { t } from "./i18n.js";
import { pictures } from "./profile.js";

// Coming back from GitHub asks by itself, but not every time: there are 60 requests per hour.
const BETWEEN = 20000;

function splitPath(path) {
  const end = path.lastIndexOf("/");
  return { folder: path.slice(0, Math.max(0, end)), name: path.slice(end + 1) };
}

// The names of the pictures that are not saved. A workflow changed by hand can have them in other folders.
async function findMissing(profile, files) {
  const folders = [...new Set(files.map(({ folder }) => folder))];
  const saved = await Promise.all(folders.map((folder) => pictures(profile, folder)));
  return files.filter(({ folder, name }) => !saved[folders.indexOf(folder)].has(name)).map(({ name }) => name);
}

function describeMissing(missing, files) {
  if (!missing.length) return t.ready;
  return missing.length < files.length ? t.missingSome(missing.join(", ")) : t.notYet;
}

// Calls "done" each time that the visitor comes back to this page, while "element" is in it.
function onReturn(element, done) {
  function onChange() {
    if (!element.isConnected) {
      document.removeEventListener("visibilitychange", onChange);
      return;
    }
    if (!document.hidden) done();
  }
  document.addEventListener("visibilitychange", onChange);
}

// The button to look for the pictures of a list of cards, and the answer. "opener" is the button that takes to GitHub.
// Without it, there is nothing to do there and it looks for them now.
export function waitForPictures(profile, list, opener) {
  const files = list.map((line) => splitPath(line.slice(0, line.indexOf(":"))));
  const answer = el("p", { className: "answer", role: "status" });
  const button = el("button", { type: "button", textContent: t.look });
  let isAsking = false;
  let isOpened = false;
  let isReady = false;
  let lastAsked = 0;

  async function ask() {
    if (isAsking) return;
    isAsking = true;
    lastAsked = Date.now();
    answer.textContent = t.looking;
    try {
      const missing = await findMissing(profile, files);
      isReady = !missing.length;
      answer.textContent = describeMissing(missing, files);
    } catch (error) {
      answer.textContent = error.message;
    }
    answer.classList.toggle("works", isReady);
    isAsking = false;
  }

  button.addEventListener("click", ask);
  opener?.addEventListener("click", () => {
    isOpened = true;
  });
  onReturn(button, () => {
    const isTime = Date.now() - lastAsked > BETWEEN;
    if (isOpened && !isReady && isTime) ask();
  });
  if (!opener) ask();
  return { button, answer };
}
