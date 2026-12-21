import type { GameWithRounds, Question } from "@/lib/types";

export function calcPointsDelta(
  question: Question,
  isCorrect: boolean,
  wagerAmount: number | null,
  wrongAnswerPenalty: boolean
): number {
  const basePoints = wagerAmount ?? question.points;

  if (isCorrect) return basePoints;
  if (!wrongAnswerPenalty) return 0;
  return -basePoints;
}

export function getMaxWager(
  question: Question,
  currentScore: number
): number {
  if (!question.is_double) return 0;

  if (question.double_type === "static_max" && question.double_max_wager) {
    return question.double_max_wager;
  }

  // Wagerable: max is current score, min is $5 (always can bet something)
  return Math.max(currentScore, 5);
}

// A Final Jeopardy wager runs from 0 to the team's score; a team at or below 0 can only wager 0.
export function clampFinalWager(wager: number, score: number): number {
  return Math.min(Math.max(wager, 0), Math.max(score, 0));
}

export function formatDollars(amount: number): string {
  if (amount < 0) return `-$${Math.abs(amount).toLocaleString()}`;
  // Math.abs turns -0, which a $0 bet judged wrong gives, into 0: (-0).toLocaleString() is "-0".
  return `$${Math.abs(amount).toLocaleString()}`;
}

/** A score change as the board shows it: +$200, -$100. */
export function signedDollars(delta: number): string {
  return `${delta > 0 ? "+" : ""}${formatDollars(delta)}`;
}

/** Ranks for scores sorted high to low, where tied scores share the higher rank: 500, 400, 400, 300 rank 1, 2, 2, 4. */
export function ranks(scores: number[]): number[] {
  return scores.map((score) => scores.indexOf(score) + 1);
}

const ordinalRule = new Intl.PluralRules("en", { type: "ordinal" });
const ordinalSuffix: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };

/** 1st, 2nd, 3rd, 4th, 11th, 21st. */
export function ordinal(n: number): string {
  return `${n}${ordinalSuffix[ordinalRule.select(n)] ?? "th"}`;
}

/** Why a game cannot start a session yet, in words for the host, or null when it can. */
export function launchBlocker(game: { teams: unknown[]; rounds: unknown[] }): string | null {
  if (game.rounds.length === 0) return "Add a round to launch.";
  if (game.teams.length < 2) return "Add at least 2 teams to launch.";
  return null;
}

export function findQuestion(game: GameWithRounds, questionId: string): Question | undefined {
  for (const round of game.rounds) {
    for (const category of round.categories) {
      const q = category.questions.find((q) => q.id === questionId);
      if (q) return q;
    }
  }
}

export function sortGame(game: GameWithRounds): GameWithRounds {
  return {
    ...game,
    teams: [...(game.teams ?? [])].sort((a, b) => a.order - b.order),
    rounds: [...(game.rounds ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((r) => ({
        ...r,
        categories: [...(r.categories ?? [])]
          .sort((a, b) => a.order - b.order)
          .map((c) => ({
            ...c,
            questions: [...(c.questions ?? [])].sort((a, b) => a.order - b.order),
          })),
      })),
  };
}
