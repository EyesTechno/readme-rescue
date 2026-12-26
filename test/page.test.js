import assert from "node:assert/strict";
import { test } from "node:test";
import { TEXTS } from "../page/i18n.js";

const shape = (value) => (typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, shape(one)])) : typeof value);
test("every language has every text", () => { for (const texts of Object.values(TEXTS)) assert.deepEqual(shape(texts), shape(TEXTS.en)); });
