// Draws page/share.png, the picture that other sites show with a link to the page. Run "npm run share" if the cards
// change a lot.
import { join } from "node:path";
import { chromium } from "@playwright/test";
import card from "../cards/stats.js";
import { example } from "../src/example.js";

const DAY = "2026-01-01";
const STYLE = `
  body {
    margin: 0; height: 630px; box-sizing: border-box; padding: 64px 72px;
    background: #fbfaf6; color: #1d2a35; font: 34px/1.35 system-ui, sans-serif;
  }
  h1 { margin: 0 0 8px; font-size: 92px; line-height: 1.05; letter-spacing: -.03em; }
  p { margin: 0 0 48px; }
  div { display: grid; grid-template-columns: 400px 1fr; gap: 56px; align-items: center; }
  span {
    display: grid; place-items: center; height: 250px;
    border: 4px dashed #b8beb8; border-radius: 16px; color: #52606d; font-size: 30px;
  }
  img { width: 100%; display: block; }
`;

const svg = card.render(example("octocat", DAY), { show_icons: "true" }, { now: new Date(DAY) });
const picture = "data:image/svg+xml," + encodeURIComponent(svg).replaceAll("'", "%27");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
await page.setContent(
  `<style>${STYLE}</style><h1>readme-rescue</h1><p>Repairs the broken cards on a GitHub profile</p>` +
    `<div><span>No picture</span><img src="${picture}"></div>`,
);
await page.screenshot({ path: join(import.meta.dirname, "..", "page", "share.png") });
await browser.close();
