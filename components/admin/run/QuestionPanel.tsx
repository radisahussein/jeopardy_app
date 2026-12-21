"use client";

import { useId, useState } from "react";
import { Check, CircleCheck, CircleMinus, CircleX, X } from "lucide-react";
import { GameWithRounds, Question, BoardState } from "@/lib/types";
import { formatDollars, getMaxWager, signedDollars } from "@/lib/game-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionBar, AnswerBlock, BarNote, ClueCard, StepLabel, Swatch, TeamButton } from "./parts";

type Active = NonNullable<BoardState["active_question"]>;

export default function QuestionPanel({
  game, question, active, scoreOf,
  onPickTeam, onLockWager, onJudge, onSkip, onBackToBoard,
}: {
  game: GameWithRounds;
  question: Question;
  active: Active;
  scoreOf: (teamId: string) => number;
  onPickTeam: (teamId: string) => void;
  onLockWager: (wager: number) => void;
  onJudge: (teamId: string, isCorrect: boolean) => void;
  onSkip: () => void;
  onBackToBoard: () => void;
}) {
  const category = game.rounds.flatMap((r) => r.categories).find((c) => c.id === question.category_id)?.name ?? "";
  const teamOf = (id: string | null | undefined) => game.teams.find((t) => t.id === id);
  const clue = (
    <ClueCard category={category} points={question.points} text={question.text} image={question.image_url} double={question.is_double} />
  );
  const cancel = <Secondary label="Cancel" hint="The clue stays unplayed." onClick={onBackToBoard} />;

  if (active.phase === "resolved" || active.phase === "skipped") {
    const team = active.phase === "resolved" ? teamOf(active.answering_team_id) : undefined;
    const delta = active.score_delta_event?.delta ?? 0;
    const Icon = active.phase === "skipped" ? CircleMinus : active.resolved_correct ? CircleCheck : CircleX;
    return (
      <>
        <div className="flex flex-col gap-4 p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[220ms]">
          <div className="flex items-start gap-3 rounded-lg border border-line bg-ink-850 p-4">
            <Icon
              aria-hidden
              className={`mt-0.5 size-6 shrink-0 ${
                active.phase === "skipped" ? "text-neutral" : active.resolved_correct ? "text-correct" : "text-incorrect"
              }`}
            />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 tabIndex={-1} className="text-xl font-bold text-fg">
                {team ? (
                  <>
                    <span className={active.resolved_correct ? "text-correct" : "text-incorrect"}>
                      {active.resolved_correct ? "Correct" : "Wrong"}
                    </span>
                    {` · ${team.name} `}
                    {delta !== 0 && (
                      <span className={`font-russo tabular-nums ${delta > 0 ? "text-gold" : "text-incorrect"}`}>
                        {signedDollars(delta)}
                      </span>
                    )}
                  </>
                ) : (
                  "No one got it"
                )}
              </h2>
              <p className="text-base font-medium text-fg-2">
                {team && delta !== 0 ? `${team.name} now has ${formatDollars(scoreOf(team.id))}.` : "Scores don't change."}
              </p>
            </div>
          </div>
          <AnswerBlock answer={question.answer} />
          {clue}
        </div>
        <ActionBar>
          <Button size="touch" onClick={onBackToBoard}>
            Back to board
          </Button>
        </ActionBar>
      </>
    );
  }

  if (question.is_double && active.phase === "judging") {
    const team = teamOf(active.picking_team_id);
    return (
      <>
        <div className="flex flex-col gap-4 p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[220ms]">
          {clue}
          <AnswerBlock answer={question.answer} />
          <section className="flex flex-col gap-2">
            <StepLabel>3. Judge</StepLabel>
            <p className="flex items-center gap-2 text-base font-medium text-fg-2">
              {team && <Swatch color={team.color} />}
              <span>
                <span className="font-bold text-fg">{team?.name}</span> bet{" "}
                <span className="font-russo text-gold tabular-nums">{formatDollars(active.wager_amount ?? 0)}</span>
              </span>
            </p>
          </section>
          {cancel}
        </div>
        <ActionBar>
          <BarNote>Did {team?.name} get it right?</BarNote>
          <Verdicts onJudge={(correct) => team && onJudge(team.id, correct)} />
        </ActionBar>
      </>
    );
  }

  if (question.is_double) {
    return (
      <DoubleWager
        question={question}
        clue={clue}
        cancel={cancel}
        teams={game.teams}
        picker={teamOf(active.picking_team_id)}
        scoreOf={scoreOf}
        onPickTeam={onPickTeam}
        onLockWager={onLockWager}
      />
    );
  }

  return (
    <Guessing teams={game.teams} active={active} clue={clue} cancel={cancel} answer={question.answer} onJudge={onJudge} onSkip={onSkip} />
  );
}

/** A regular clue: any team may answer, and a wrong answer leaves it open for the next team. */
function Guessing({
  teams, active, clue, cancel, answer, onJudge, onSkip,
}: {
  teams: GameWithRounds["teams"];
  active: Active;
  clue: React.ReactNode;
  cancel: React.ReactNode;
  answer: string;
  onJudge: (teamId: string, isCorrect: boolean) => void;
  onSkip: () => void;
}) {
  const [guesser, setGuesser] = useState<string | null>(null);
  const wrong: Record<string, number> = {};
  for (const a of active.attempts ?? []) if (!a.correct) wrong[a.team_id] = (wrong[a.team_id] ?? 0) + 1;
  const picked = teams.find((t) => t.id === guesser);
  const lastWrong = teams.find((t) => t.id === active.last_incorrect_team_id);
  const lost = active.score_delta_event?.team_id === lastWrong?.id ? active.score_delta_event?.delta : undefined;

  return (
    <>
      <div className="flex flex-col gap-4 p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[220ms]">
        {clue}
        <AnswerBlock answer={answer} />
        <section aria-labelledby="answering" className="flex flex-col gap-2">
          <StepLabel id="answering">Who&apos;s answering?</StepLabel>
          <div className="grid grid-cols-2 gap-2">
            {teams.map((t) => (
              <TeamButton
                key={t.id}
                team={t}
                selected={guesser === t.id}
                onClick={() => setGuesser(guesser === t.id ? null : t.id)}
                note={
                  wrong[t.id] ? (
                    <span className="flex items-center gap-1 text-sm leading-[18px] font-semibold text-incorrect">
                      <X aria-hidden className="size-3.5" strokeWidth={3} />
                      Wrong ×{wrong[t.id]}
                    </span>
                  ) : undefined
                }
              />
            ))}
          </div>
        </section>
        <div className="grid grid-cols-2 gap-4">
          <Secondary label="No one got it" hint="Shows the answer. Scores don't change." onClick={onSkip} />
          {cancel}
        </div>
      </div>
      <ActionBar>
        <BarNote>
          {picked
            ? `Judging ${picked.name}`
            : lastWrong
              ? `${lastWrong.name} got it wrong${lost ? ` (${signedDollars(lost)})` : ""}. Pick who answers next.`
              : "Pick the team that's answering"}
        </BarNote>
        <Verdicts disabled={!picked} onJudge={(correct) => picked && onJudge(picked.id, correct)} />
      </ActionBar>
    </>
  );
}

/** A double: the team that picked it bets first, and the clue counts only for that team. */
function DoubleWager({
  question, clue, cancel, teams, picker, scoreOf, onPickTeam, onLockWager,
}: {
  question: Question;
  clue: React.ReactNode;
  cancel: React.ReactNode;
  teams: GameWithRounds["teams"];
  picker: GameWithRounds["teams"][number] | undefined;
  scoreOf: (teamId: string) => number;
  onPickTeam: (teamId: string) => void;
  onLockWager: (wager: number) => void;
}) {
  const [draft, setDraft] = useState("");
  const max = picker ? getMaxWager(question, scoreOf(picker.id)) : 0;
  const min = Math.min(5, max);
  const amount = Number(draft);
  const valid = picker !== undefined && draft !== "" && amount >= min && amount <= max;

  return (
    <>
      <div className="flex flex-col gap-4 p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[220ms]">
        {clue}
        <section className="flex flex-col gap-2">
          <StepLabel>1. Who picked it?</StepLabel>
          <div className="grid grid-cols-2 gap-2">
            {teams.map((t) => (
              <TeamButton key={t.id} team={t} selected={picker?.id === t.id} onClick={() => onPickTeam(t.id)} />
            ))}
          </div>
        </section>
        {picker ? (
          <section className="flex flex-col gap-2">
            <StepLabel>2. Wager</StepLabel>
            <label htmlFor="wager" className="text-base font-medium text-fg-2">
              {picker.name} can bet up to <span className="font-russo text-gold tabular-nums">{formatDollars(max)}</span>
            </label>
            <div className="relative">
              <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-russo text-lg text-fg-3">
                $
              </span>
              <Input
                id="wager"
                inputMode="numeric"
                autoComplete="off"
                value={draft}
                onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 7))}
                aria-describedby="wager-reason"
                aria-invalid={(draft !== "" && !valid) || undefined}
                className="h-12 pl-8 font-russo text-lg text-gold tabular-nums"
              />
            </div>
            <div className="flex gap-2">
              {question.points <= max && (
                <Button variant="secondary" size="touch" className="flex-1 px-3" onClick={() => setDraft(String(question.points))}>
                  Clue value ({formatDollars(question.points)})
                </Button>
              )}
              <Button variant="secondary" size="touch" className="flex-1 px-3" onClick={() => setDraft(String(max))}>
                Max ({formatDollars(max)})
              </Button>
            </div>
          </section>
        ) : (
          <p className="text-sm text-fg-3">2. Wager and 3. Judge come next.</p>
        )}
        {cancel}
      </div>
      <ActionBar>
        <p id="wager-reason" aria-live="polite" className="text-center text-sm font-semibold text-fg-2">
          {!picker
            ? "Pick the team that picked the clue"
            : valid
              ? `${picker.name} bets ${formatDollars(amount)}`
              : `Enter ${formatDollars(min)} to ${formatDollars(max)}`}
        </p>
        <Button size="touch" disabled={!valid} onClick={() => onLockWager(amount)}>
          Lock wager
        </Button>
      </ActionBar>
    </>
  );
}

/** Wrong on the left and Correct on the right, both at the foot of the screen, away from the team buttons. */
function Verdicts({ disabled, onJudge }: { disabled?: boolean; onJudge: (correct: boolean) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button variant="danger" size="verdict" disabled={disabled} onClick={() => onJudge(false)}>
        <X aria-hidden className="size-5" strokeWidth={3} />
        Wrong
      </Button>
      <Button variant="correct" size="verdict" disabled={disabled} onClick={() => onJudge(true)}>
        <Check aria-hidden className="size-5" strokeWidth={3} />
        Correct
      </Button>
    </div>
  );
}

function Secondary({ label, hint, onClick }: { label: string; hint: string; onClick: () => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <Button variant="ghost" size="touch" className="w-full border-line" aria-describedby={id} onClick={onClick}>
        {label}
      </Button>
      <p id={id} className="text-center text-sm text-fg-3">
        {hint}
      </p>
    </div>
  );
}
