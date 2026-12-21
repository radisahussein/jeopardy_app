import { calcPointsDelta } from "@/lib/game-utils";
import type { Question } from "@/lib/types";

// Sample data for the public homepage. Nothing here comes from a database.

export const SAMPLE_TEAMS = [
  { id: "t1", name: "Smarty Pants", color: "#4ADE80" },
  { id: "t2", name: "Know-It-Owls", color: "#FF6B93" },
  { id: "t3", name: "Trivia Newtons", color: "#FFDB58" },
] as const;

export type SampleClue = Question & { category: string };

const clue = (
  id: string,
  category: string,
  points: number,
  text: string,
  answer: string,
  double?: boolean,
): SampleClue => ({
  id,
  category,
  category_id: category,
  points,
  text,
  answer,
  order: points / 100,
  is_double: !!double,
  double_type: double ? "wagerable" : null,
  double_max_wager: null,
  image_url: null,
  created_at: "",
});

export const SAMPLE_BOARD: { category: string; clues: SampleClue[] }[] = [
  {
    category: "Geography",
    clues: [
      clue("g1", "Geography", 100, "This is the capital city of France.", "Paris"),
      clue("g2", "Geography", 200, "The longest river in Africa.", "The Nile"),
      clue("g3", "Geography", 300, "The only continent with no permanent residents.", "Antarctica"),
    ],
  },
  {
    category: "Science",
    clues: [
      clue("s1", "Science", 100, "The planet closest to the Sun.", "Mercury"),
      clue("s2", "Science", 200, "H2O is the chemical formula for this.", "Water"),
      clue("s3", "Science", 300, "The unit of force named for an English physicist.", "The newton", true),
    ],
  },
  {
    category: "Movies",
    clues: [
      clue("m1", "Movies", 100, "The toy cowboy in Toy Story.", "Woody"),
      clue("m2", "Movies", 200, "The fish who gets lost in Finding Nemo is this colour.", "Orange"),
      clue("m3", "Movies", 300, "This 1997 ship-set film won eleven Oscars.", "Titanic"),
    ],
  },
  {
    category: "Food",
    clues: [
      clue("f1", "Food", 100, "Pasta dough is mostly flour and this.", "Eggs or water"),
      clue("f2", "Food", 200, "The country where sushi began.", "Japan"),
      clue("f3", "Food", 300, "The spice that makes paella yellow.", "Saffron"),
    ],
  },
];

/** The wrong-answer penalty is on in the demo, so a miss costs the clue's points. */
export const SAMPLE_PENALTY = true;

type Step = { team: number; clue: string; correct: boolean; wager?: number };

// One sample game, replayed through the app's own scoring rule for the chart and the podium.
const SCRIPT: Step[] = [
  { team: 0, clue: "g1", correct: true },
  { team: 1, clue: "s1", correct: true },
  { team: 2, clue: "m1", correct: false },
  { team: 0, clue: "f1", correct: true },
  { team: 2, clue: "g2", correct: true },
  { team: 1, clue: "m2", correct: true },
  { team: 2, clue: "s3", correct: true, wager: 200 },
  { team: 2, clue: "f2", correct: false },
  { team: 1, clue: "g3", correct: true },
  { team: 0, clue: "m3", correct: true },
];

const allClues = SAMPLE_BOARD.flatMap((c) => c.clues);

/** Running totals for each team after each answer, starting from $0. */
export function sampleHistory(): number[][] {
  const scores = SAMPLE_TEAMS.map(() => 0);
  const history = [scores.slice()];
  for (const step of SCRIPT) {
    const q = allClues.find((c) => c.id === step.clue)!;
    scores[step.team] += calcPointsDelta(q, step.correct, step.wager ?? null, SAMPLE_PENALTY);
    history.push(scores.slice());
  }
  return history;
}
