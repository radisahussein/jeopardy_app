// The game's pure rules: scoring (prd.md, "Scoring" and "Final Jeopardy Flow") and the JSON import format
// (prd.md, "JSON Import Format"). Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Question } from "./types.ts";
import { calcPointsDelta, getMaxWager, clampFinalWager } from "./game-utils.ts";
import { validateImportData } from "./game-import.ts";

// Questions as the seed stores them (supabase/seed.sql).
const question: Question = {
  id: "c0000000-0000-0000-0000-000000000001",
  category_id: "c0000000-0000-0000-0000-000000000002",
  points: 300,
  text: "This is the smallest country in the world by area.",
  answer: "Vatican City",
  order: 2,
  is_double: false,
  double_type: null,
  double_max_wager: null,
  is_final_jeopardy: false,
  image_url: null,
  created_at: "2026-01-01T00:00:00Z",
};
const wagerable: Question = { ...question, points: 500, is_double: true, double_type: "wagerable" };
const capped: Question = { ...question, points: 400, is_double: true, double_type: "static_max", double_max_wager: 1000 };

test("scoring: a correct answer adds the question's points", () => {
  assert.equal(calcPointsDelta(question, true, null, true), 300);
});

test("scoring: a wrong answer takes the points only when the game's penalty is on", () => {
  assert.equal(calcPointsDelta(question, false, null, true), -300);
  assert.equal(calcPointsDelta(question, false, null, false), 0);
});

test("scoring: a double moves the score by the wager, not the question's points", () => {
  assert.equal(calcPointsDelta(wagerable, true, 1200, true), 1200);
  assert.equal(calcPointsDelta(wagerable, false, 1200, true), -1200);
});

test("double wager limit: a wagerable double allows up to the team's score, and at least $5", () => {
  assert.equal(getMaxWager(wagerable, 2300), 2300);
  assert.equal(getMaxWager(wagerable, 0), 5);
  assert.equal(getMaxWager(wagerable, -400), 5);
});

test("double wager limit: a static_max double allows up to the cap the host set", () => {
  assert.equal(getMaxWager(capped, 2300), 1000);
  assert.equal(getMaxWager(capped, 0), 1000);
});

test("Final Jeopardy wager: runs from 0 to the team's score", () => {
  assert.equal(clampFinalWager(2300, 4700), 2300);
  assert.equal(clampFinalWager(999999, 4700), 4700);
  assert.equal(clampFinalWager(-500, 4700), 0);
});

test("Final Jeopardy wager: a team at or below 0 can only wager 0", () => {
  assert.equal(clampFinalWager(300, -200), 0);
  assert.equal(clampFinalWager(300, 0), 0);
});

const template = JSON.parse(readFileSync(new URL("../public/jeopardy-template.json", import.meta.url), "utf8"));

test("import: the template the editor offers for download is accepted", () => {
  assert.doesNotThrow(() => validateImportData(template));
});

test("import: points must be a whole number, because the database column is an integer", () => {
  const file = structuredClone(template);
  file.rounds[0].categories[0].questions[0].points = 100.5;
  assert.throws(() => validateImportData(file), /rounds\[0\]\.categories\[0\]\.questions\[0\] needs whole-number "points"/);
});

test("import: double_type must be wagerable or static_max", () => {
  const file = structuredClone(template);
  file.rounds[0].categories[0].questions[0].double_type = "daily";
  assert.throws(() => validateImportData(file), /"double_type" must be "wagerable" or "static_max"/);
});
