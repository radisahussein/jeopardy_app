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
  return `$${amount.toLocaleString()}`;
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
