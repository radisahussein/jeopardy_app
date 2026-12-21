"use client";

import { Fragment, useState } from "react";
import { Check, X } from "lucide-react";
import { BoardState, FinalJeopardyQuestion, Team } from "@/lib/types";
import { clampFinalWager, formatDollars, signedDollars } from "@/lib/game-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionBar, AnswerBlock, BarNote, Swatch } from "./parts";

const STEPS = ["Bets", "Clue", "Judge"] as const;

export default function FinalJeopardyPanel({
  teams, scoreOf, screen, question, bets, verdicts, onLockBets, onReveal, onJudge, onEnd,
}: {
  teams: Team[];
  scoreOf: (teamId: string) => number;
  screen: BoardState["screen"];
  question: FinalJeopardyQuestion | null;
  bets: Record<string, number>;
  verdicts: Record<string, boolean>;
  onLockBets: (bets: Record<string, number>) => void;
  onReveal: () => void;
  onJudge: (teamId: string, isCorrect: boolean) => void;
  onEnd: (unjudged: number) => void;
}) {
  const step = screen === "final_reveal" ? 2 : screen === "final_question" ? 1 : 0;

  return (
    <>
      <div className="flex flex-col gap-4 p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[220ms]">
        <div className="flex flex-col gap-1">
          <h2 tabIndex={-1} className="text-xl font-bold text-fg">
            Final round
          </h2>
          <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
            {STEPS.map((name, i) => (
              <Fragment key={name}>
                {i > 0 && <li aria-hidden className="text-fg-3">·</li>}
                <li aria-current={i === step ? "step" : undefined} className={i === step ? "text-gold" : "text-fg-3"}>
                  {i + 1} {name}
                </li>
              </Fragment>
            ))}
          </ol>
        </div>
        {question && step > 0 && (
          <section className="rounded-lg border border-line bg-ink-850 p-4">
            <h3 className="text-sm font-semibold text-fg-2">{question.category}</h3>
            <p className="mt-2 text-lg leading-[25px] font-semibold text-fg">{question.text}</p>
          </section>
        )}
        {question && step > 0 && <AnswerBlock answer={question.answer} />}
        {step === 0 && question && (
          <p className="text-base font-medium text-fg-2">
            Category: <span className="font-bold text-fg">{question.category}</span>. Collect each team&apos;s bet before
            the clue shows.
          </p>
        )}
        {step === 2 && <Judging teams={teams} bets={bets} verdicts={verdicts} onJudge={onJudge} />}
      </div>
      {step === 0 && <Bets teams={teams} scoreOf={scoreOf} onLockBets={onLockBets} />}
      {step === 1 && (
        <ActionBar>
          <BarNote>The TV shows the clue. Reveal the answer once every team has written theirs.</BarNote>
          <Button size="touch" onClick={onReveal}>
            Show answer and judge
          </Button>
        </ActionBar>
      )}
      {step === 2 && (
        <ActionBar>
          <Button
            size="touch"
            variant={teams.every((t) => t.id in verdicts) ? "primary" : "secondary"}
            onClick={() => onEnd(teams.filter((t) => !(t.id in verdicts)).length)}
          >
            Show final scores
          </Button>
        </ActionBar>
      )}
    </>
  );
}

/** One bet per team, from $0 up to the team's score. A team at $0 or below sits out the bet. */
function Bets({
  teams, scoreOf, onLockBets,
}: {
  teams: Team[];
  scoreOf: (teamId: string) => number;
  onLockBets: (bets: Record<string, number>) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const betting = teams.filter((t) => scoreOf(t.id) > 0);
  const over = betting.filter((t) => drafts[t.id] && Number(drafts[t.id]) > scoreOf(t.id));
  const missing = betting.filter((t) => !drafts[t.id]);
  const reason =
    over.length > 0
      ? `${over[0].name} can bet up to ${formatDollars(scoreOf(over[0].id))}`
      : missing.length === 1
        ? `Enter a bet for ${missing[0].name}`
        : missing.length > 1
          ? `Enter a bet for ${missing.length} teams`
          : null;

  return (
    <>
      <ul aria-label="Bets" className="-mt-2 flex flex-col gap-2 px-4 pb-4">
        {teams.map((t) => {
          const score = scoreOf(t.id);
          const id = `bet-${t.id}`;
          const tooHigh = over.includes(t);
          return (
            <li key={t.id} className="flex items-center gap-3 rounded-md border border-line bg-ink-850 px-3 py-2">
              <label htmlFor={score > 0 ? id : undefined} className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 items-center gap-2">
                  <Swatch color={t.color} />
                  <span className="truncate text-base font-bold text-fg">{t.name}</span>
                </span>
                <span id={`${id}-hint`} className={`text-sm ${tooHigh ? "font-semibold text-incorrect" : "text-fg-2"}`}>
                  {score > 0 ? `Up to ${formatDollars(score)}` : `Has ${formatDollars(score)}`}
                </span>
              </label>
              {score > 0 ? (
                <div className="relative w-32 shrink-0">
                  <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-russo text-fg-3">
                    $
                  </span>
                  <Input
                    id={id}
                    inputMode="numeric"
                    autoComplete="off"
                    value={drafts[t.id] ?? ""}
                    onChange={(e) => setDrafts((d) => ({ ...d, [t.id]: e.target.value.replace(/\D/g, "").slice(0, 7) }))}
                    aria-describedby={`${id}-hint`}
                    aria-invalid={tooHigh || undefined}
                    className="h-12 pl-7 font-russo text-lg text-gold tabular-nums"
                  />
                </div>
              ) : (
                <span className="shrink-0 text-sm font-semibold text-fg-3">Can&apos;t bet</span>
              )}
            </li>
          );
        })}
      </ul>
      <ActionBar>
        {reason && <BarNote>{reason}</BarNote>}
        <Button
          size="touch"
          disabled={reason !== null}
          onClick={() =>
            onLockBets(Object.fromEntries(teams.map((t) => [t.id, clampFinalWager(Number(drafts[t.id] ?? 0), scoreOf(t.id))])))
          }
        >
          Lock bets and show clue
        </Button>
      </ActionBar>
    </>
  );
}

/**
 * Each team is judged once; its verdict then replaces the buttons, so a second tap cannot score it twice.
 * Change flips a verdict, and the database moves the score by the difference.
 */
function Judging({
  teams, bets, verdicts, onJudge,
}: {
  teams: Team[];
  bets: Record<string, number>;
  verdicts: Record<string, boolean>;
  onJudge: (teamId: string, isCorrect: boolean) => void;
}) {
  const judged = teams.filter((t) => t.id in verdicts).length;
  return (
    <section aria-labelledby="judge" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="judge" className="text-sm font-semibold text-fg-2">
          Judge each team
        </h3>
        <p aria-live="polite" className="text-sm font-semibold text-fg-2">
          {judged} of {teams.length} judged
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {teams.map((t) => {
          const bet = bets[t.id] ?? 0;
          const verdict = verdicts[t.id];
          return (
            <li key={t.id} className="flex flex-col gap-2 rounded-md border border-line bg-ink-850 p-3">
              <div className="flex items-center gap-2">
                <Swatch color={t.color} />
                <span className="min-w-0 flex-1 truncate text-base font-bold text-fg">{t.name}</span>
                <span className="shrink-0 text-sm text-fg-2">
                  Bet <span className="font-russo text-gold tabular-nums">{formatDollars(bet)}</span>
                </span>
              </div>
              {verdict === undefined ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="danger" size="touch" aria-label={`${t.name} wrong`} onClick={() => onJudge(t.id, false)}>
                    <X aria-hidden strokeWidth={3} />
                    Wrong
                  </Button>
                  <Button variant="correct" size="touch" aria-label={`${t.name} correct`} onClick={() => onJudge(t.id, true)}>
                    <Check aria-hidden strokeWidth={3} />
                    Correct
                  </Button>
                </div>
              ) : (
                <div className="flex h-12 items-center gap-2 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[220ms]">
                  {verdict ? (
                    <Check aria-hidden className="size-5 text-correct" strokeWidth={3} />
                  ) : (
                    <X aria-hidden className="size-5 text-incorrect" strokeWidth={3} />
                  )}
                  <span className="flex-1 text-base font-bold text-fg">
                    {verdict ? "Correct" : "Wrong"}{" "}
                    <span className={`font-russo tabular-nums ${verdict ? "text-gold" : "text-incorrect"}`}>
                      {signedDollars(verdict ? bet : -bet)}
                    </span>
                  </span>
                  <Button
                    variant="ghost"
                    size="touch"
                    aria-label={`Change ${t.name} to ${verdict ? "wrong" : "correct"}`}
                    onClick={() => onJudge(t.id, !verdict)}
                  >
                    Change
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
