"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { calcPointsDelta, formatDollars, getMaxWager, ordinal, ranks, signedDollars } from "@/lib/game-utils";
import { SAMPLE_BOARD, SAMPLE_PENALTY, SAMPLE_TEAMS, type SampleClue } from "@/lib/showcase";
import { cn } from "@/lib/utils";

type Phase =
  | { kind: "board" }
  | { kind: "pick"; clue: SampleClue }
  | { kind: "bet"; clue: SampleClue; team: number; wager: number }
  | { kind: "judge"; clue: SampleClue; team: number; wager: number | null };

const START = SAMPLE_TEAMS.map(() => 0);

const phoneButton =
  "h-11 rounded-md border border-line-strong bg-ink-800 px-3 text-sm font-bold text-fg transition-[transform,background-color] duration-150 ease-out hover:bg-ink-700 motion-safe:active:scale-[0.97]";

export default function GameDemo() {
  const [scores, setScores] = useState<number[]>(START);
  const [done, setDone] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "board" });
  const [last, setLast] = useState<{ team: number; delta: number; correct: boolean } | null>(null);

  const places = ranks(scores.toSorted((a, b) => b - a));
  const placeOf = (i: number) => places[scores.toSorted((a, b) => b - a).indexOf(scores[i])];

  function resolve(correct: boolean) {
    if (phase.kind !== "judge") return;
    const delta = calcPointsDelta(phase.clue, correct, phase.wager, SAMPLE_PENALTY);
    setScores((s) => s.map((v, i) => (i === phase.team ? v + delta : v)));
    setDone((d) => [...d, phase.clue.id]);
    setLast({ team: phase.team, delta, correct });
    setPhase({ kind: "board" });
  }

  function reset() {
    setScores(START);
    setDone([]);
    setLast(null);
    setPhase({ kind: "board" });
  }

  const open = phase.kind === "board" ? null : phase.clue;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_17rem] lg:items-start" aria-label="Sample game demo">
      {/* TV */}
      <div className="overflow-hidden rounded-xl border border-line bg-ink-950 shadow-float">
        <div className="flex aspect-video flex-col gap-2 p-3 sm:p-4">
          <p className="text-center text-xs font-semibold text-fg-3 sm:text-sm">Round 1</p>
          <div className="flex-1 overflow-hidden rounded-lg bg-ink-850 p-2 sm:p-3">
            {!open ? (
              <div className="grid h-full grid-cols-4 gap-1.5 sm:gap-2">
                {SAMPLE_BOARD.map((col) => (
                  <div key={col.category} className="flex flex-col gap-1.5 sm:gap-2">
                    <div className="flex h-1/4 items-center justify-center rounded-sm bg-ink-700 px-1 text-center font-russo text-[0.6rem] uppercase leading-tight sm:text-xs">
                      {col.category}
                    </div>
                    {col.clues.map((q) => (
                      <div
                        key={q.id}
                        className={cn(
                          "flex flex-1 items-center justify-center rounded-sm bg-ink-800 font-russo text-sm text-gold transition-opacity duration-200 ease-out sm:text-xl",
                          done.includes(q.id) && "opacity-0",
                        )}
                      >
                        ${q.points}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : phase.kind === "bet" ? (
              <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                <p className="font-russo text-lg text-gold uppercase sm:text-3xl">Double points</p>
                <p className="text-xs text-fg-2 sm:text-base">{SAMPLE_TEAMS[phase.team].name} is placing a bet</p>
                <p className="font-russo text-xl sm:text-4xl">{formatDollars(phase.wager)}</p>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <p className="font-russo text-xs uppercase sm:text-base">
                  {open.category} <span className="text-gold">${open.points}</span>
                </p>
                <p className="px-2 text-sm font-medium sm:text-2xl">{open.text}</p>
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {SAMPLE_TEAMS.map((t, i) => (
              <div
                key={t.id}
                className={cn(
                  "corner-cut rounded-sm bg-ink-850 px-2 py-1 sm:px-3 sm:py-1.5",
                  placeOf(i) === 1 && done.length > 0 && "outline outline-1 -outline-offset-1 outline-gold",
                )}
              >
                <div className="flex items-center justify-between gap-1 text-[0.65rem] font-semibold sm:text-sm">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: t.color }} />
                    <span className="truncate">{t.name}</span>
                  </span>
                  <span className="text-fg-3">{done.length > 0 ? ordinal(placeOf(i)) : ""}</span>
                </div>
                <p className={cn("font-russo text-base sm:text-2xl", scores[i] < 0 ? "text-incorrect" : "text-gold")}>
                  {formatDollars(scores[i])}
                </p>
              </div>
            ))}
          </div>
        </div>
        <p className="border-t border-line px-4 py-2 text-xs text-fg-3">TV board: what the room sees</p>
      </div>

      {/* Phone */}
      <div className="mx-auto w-full max-w-72 rounded-[1.75rem] border border-line-strong bg-ink-900 p-3 shadow-float lg:max-w-none">
        <div className="flex min-h-80 flex-col gap-3 rounded-[1.25rem] bg-ink-850 p-3">
          {phase.kind === "board" && (
            <>
              <p className="text-sm font-semibold text-fg-2">
                {last ? (
                  <span className={last.correct ? "text-correct" : "text-incorrect"}>
                    {SAMPLE_TEAMS[last.team].name} {signedDollars(last.delta)}
                  </span>
                ) : (
                  "Tap a clue"
                )}
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {SAMPLE_BOARD.map((col) => (
                  <div key={col.category} className="flex flex-col gap-1.5">
                    <span className="truncate text-center text-[0.6rem] font-bold text-fg-3 uppercase">{col.category}</span>
                    {col.clues.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        disabled={done.includes(q.id)}
                        onClick={() => setPhase({ kind: "pick", clue: q })}
                        aria-label={`${q.category} ${q.points}`}
                        className="h-10 rounded-md bg-ink-700 text-xs font-bold text-gold transition-[transform,opacity] duration-150 ease-out hover:bg-ink-600 disabled:opacity-25 motion-safe:active:scale-[0.97]"
                      >
                        {q.points}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              {done.length === 0 && <p className="text-xs text-fg-3">Try the Science $300 clue for a double.</p>}
            </>
          )}
          {phase.kind === "pick" && (
            <>
              <p className="text-xs font-bold text-fg-3 uppercase">
                {phase.clue.category} ${phase.clue.points}
              </p>
              <p className="rounded-md bg-ink-800 p-2 text-sm">
                <span className="text-fg-3">Answer: </span>
                <span className="font-semibold text-correct">{phase.clue.answer}</span>
              </p>
              <p className="text-sm font-semibold text-fg-2">Who answered?</p>
              <div className="flex flex-col gap-1.5">
                {SAMPLE_TEAMS.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    className={phoneButton}
                    onClick={() =>
                      setPhase(
                        phase.clue.is_double
                          ? { kind: "bet", clue: phase.clue, team: i, wager: getMaxWager(phase.clue, scores[i]) }
                          : { kind: "judge", clue: phase.clue, team: i, wager: null },
                      )
                    }
                  >
                    {t.name}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setPhase({ kind: "board" })} className="text-sm font-semibold text-fg-3 hover:text-fg">
                Back to board
              </button>
            </>
          )}
          {phase.kind === "bet" && (
            <>
              <p className="text-sm font-semibold text-gold">{SAMPLE_TEAMS[phase.team].name}: double points</p>
              <label htmlFor="demo-bet" className="text-sm text-fg-2">
                Bet: <span className="font-bold text-fg">{formatDollars(phase.wager)}</span>
              </label>
              <input
                id="demo-bet"
                type="range"
                min={5}
                max={getMaxWager(phase.clue, scores[phase.team])}
                step={5}
                value={phase.wager}
                onChange={(e) => setPhase({ ...phase, wager: Number(e.target.value) })}
                className="w-full accent-[#FFDB58]"
              />
              <p className="text-xs text-fg-3">
                The most a team can bet is its score, or $5 when it has less.
              </p>
              <button
                type="button"
                className={cn(phoneButton, "bg-gold text-on-gold hover:bg-gold-hover")}
                onClick={() => setPhase({ kind: "judge", clue: phase.clue, team: phase.team, wager: phase.wager })}
              >
                Lock in bet
              </button>
            </>
          )}
          {phase.kind === "judge" && (
            <>
              <p className="text-xs font-bold text-fg-3 uppercase">
                {phase.clue.category} {phase.wager ? formatDollars(phase.wager) : `$${phase.clue.points}`}
              </p>
              <p className="rounded-md bg-ink-800 p-2 text-sm">
                <span className="text-fg-3">Answer: </span>
                <span className="font-semibold text-correct">{phase.clue.answer}</span>
              </p>
              <p className="text-sm font-semibold text-fg-2">Did {SAMPLE_TEAMS[phase.team].name} get it?</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => resolve(true)} className={cn(phoneButton, "h-14 border-transparent bg-correct-fill hover:bg-correct-fill-hover")}>
                  Correct
                </button>
                <button type="button" onClick={() => resolve(false)} className={cn(phoneButton, "h-14 border-transparent bg-incorrect-fill hover:bg-incorrect-fill-hover")}>
                  Wrong
                </button>
              </div>
            </>
          )}
        </div>
        <div className="flex items-center justify-between px-2 pt-2 text-xs text-fg-3">
          <span>Host&rsquo;s phone</span>
          <button type="button" onClick={reset} className="flex items-center gap-1 font-semibold hover:text-fg">
            <RotateCcw aria-hidden className="size-3" />
            Reset
          </button>
        </div>
      </div>
      <p className="text-sm text-fg-3 lg:col-span-2">
        Sample game. Nothing you tap here is saved. A wrong answer costs the clue&rsquo;s points, as it does when that setting is on.
      </p>
    </div>
  );
}
