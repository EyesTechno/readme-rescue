// What the tools of the MCP server take and give.
import * as z from "zod/v4";
import { LONGEST } from "./github.js";

const profile = {
  username: z
    .string()
    .max(200)
    .describe('GitHub username of the owner of the profile: "octocat", "@octocat" or the address of the profile'),
  readme: z
    .string()
    .min(1)
    .max(LONGEST)
    .optional()
    .describe(
      "Whole text of a README that is not on GitHub yet, to use in place of the one on the profile. " +
        "It is sent to GitHub to know what visitors would see, and it is not saved there",
    ),
};

export const CHECK_INPUT = z.strictObject({
  ...profile,
  limit: z.number().int().min(1).max(100).default(20).describe("Most items in each list. The broken ones go first"),
});

const images = z.array(z.string().max(2000)).max(100).default([]);

export const REPAIR_INPUT = z.strictObject({
  ...profile,
  method: z
    .enum(["workflow", "other_server"])
    .default("workflow")
    .describe(
      '"workflow" draws the cards in the repository of the owner. ' +
        '"other_server" keeps the original design and needs no workflow, but the cards come from servers of other people. ' +
        "Use it only if it is asked for",
    ),
  use_own_numbers: z
    .boolean()
    .default(false)
    .describe("Cards about another account show the numbers of the owner of the profile"),
  correct_images: images.describe(
    'Addresses from "other_broken_images" of check_profile_readme with "correctable", to change each one ' +
      "for the address where the same picture is now",
  ),
  remove_images: images.describe(
    'Addresses from "other_broken_images" of check_profile_readme to take out of the README. ' +
      "Only if the owner wants it, because they can be down only for a while",
  ),
  max_characters: z
    .number()
    .int()
    .min(1000)
    .max(LONGEST * 2)
    .default(40000)
    .describe("A README or a workflow longer than this comes without its content, never cut"),
});

// A list that can be cut: how many there are, and the ones that are given.
const part = (item) => z.object({ total: z.number().int(), shown: z.array(item) });

const card = z.object({
  service: z.string(),
  address: z.string(),
  state: z.enum(["broken", "works", "unsure"]),
  about: z.string().describe("The account in the card"),
  new_card: z.string().nullable().describe("The card that repairs it"),
  notes: z.array(z.string()),
});

export const CHECKED = z.object({
  owner: z.string(),
  summary: z.string(),
  cards: part(card),
  other_broken_images: part(
    z.object({
      address: z.string(),
      correctable: z.boolean().describe("The same picture is known to be at another address"),
      removable: z.boolean(),
    }),
  ).describe("Broken images that are not cards. They can be down only for a while"),
  no_answer: z.number().int().describe("Images that did not answer in time, so nobody knows if they are broken"),
  own_cards: z
    .object({ total: z.number().int(), missing: z.array(z.string()) })
    .describe("Pictures from readme-rescue that the README already shows, and the ones that are not in the repository"),
});

export const REPAIRED = z.object({
  owner: z.string(),
  summary: z.string(),
  steps: z.array(z.string()).describe("What the owner has to do, in order"),
  workflow: z
    .object({
      path: z.string(),
      action: z.enum(["create", "update", "add_lines", "none"]),
      characters: z.number().int(),
      content: z.string().nullable(),
    })
    .nullable(),
  readme: z
    .object({
      path: z.string(),
      characters: z.number().int(),
      content: z.string().nullable(),
      changes: part(z.string()).describe(
        'Lines that change, "- " before and "+ " after, to show them. Long ones are cut',
      ),
    })
    .nullable(),
  notes: z.array(z.string()),
});
