"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu } from "@base-ui/react/menu";
import { ArrowLeft, EllipsisVertical, MonitorPlay, Trophy, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { GameWithRounds, GameSession, SessionTeam, SessionTeamWithTeam, BoardState, Json } from "@/lib/types";
import { formatDollars, calcPointsDelta, getMaxWager, findQuestion } from "@/lib/game-utils";
import { buttonVariants } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import IdlePanel from "./run/IdlePanel";
import QuestionPanel from "./run/QuestionPanel";
import FinalJeopardyPanel from "./run/FinalJeopardyPanel";
import { ActionBar, Swatch } from "./run/parts";

type Props = {
  session: GameSession;
  game: GameWithRounds;
  initialSessionTeams: SessionTeamWithTeam[];
};

const SAVE_FAILED = "Couldn't save that. Check the connection and try again.";

export default function RunPanel({ session: initialSession, game, initialSessionTeams }: Props) {
  const supabase = createClient();
  const [confirm, confirmDialog] = useConfirm();

  const [session, setSession] = useState(initialSession);
  const [sessionTeams, setSessionTeams] = useState(initialSessionTeams);
  const [finalBets, setFinalBets] = useState<Record<string, number>>({});
  const [finalVerdicts, setFinalVerdicts] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Bets and verdicts live in the database, so a phone that reloads mid-final picks them up again.
  useEffect(() => {
    if (session.status !== "final_jeopardy") return;
    supabase
      .from("final_jeopardy_submissions")
      .select("team_id, wager_amount, is_correct")
      .eq("session_id", session.id)
      .then(({ data }) => {
        if (!data?.length) return;
        setFinalBets(Object.fromEntries(data.map((d) => [d.team_id, d.wager_amount])));
        setFinalVerdicts(Object.fromEntries(data.filter((d) => d.is_correct !== null).map((d) => [d.team_id, d.is_correct!])));
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.status, session.id]);

  // A second device, such as a phone beside a laptop, may run the same session. Following its rows keeps this
  // panel from writing back a board it no longer shows; reading them again on every (re)subscribe catches up
  // after a phone wakes from sleep.
  useEffect(() => {
    const supabase = createClient();
    const setScores = (rows: Pick<SessionTeam, "id" | "score">[]) =>
      setSessionTeams((prev) => prev.map((st) => ({ ...st, score: rows.find((r) => r.id === st.id)?.score ?? st.score })));

    const channel = supabase
      .channel(`run-${session.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "game_sessions", filter: `id=eq.${session.id}` },
        ({ new: row }) => setSession(row as GameSession)
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "session_teams", filter: `session_id=eq.${session.id}` },
        ({ new: row }) => setScores([row as SessionTeam])
      )
      .subscribe(async (status) => {
        if (status !== "SUBSCRIBED") {
          setOffline(true);
          return;
        }
        setOffline(false);
        const [{ data: row }, { data: scores }] = await Promise.all([
          supabase.from("game_sessions").select("*").eq("id", session.id).single(),
          supabase.from("session_teams").select("id, score").eq("session_id", session.id),
        ]);
        if (row) setSession(row as unknown as GameSession);
        if (scores) setScores(scores);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session.id]);

  const boardState = session.board_state;
  const currentRound = game.rounds.find((r) => r.id === session.current_round_id) ?? game.rounds[0];
  const currentRoundIdx = game.rounds.findIndex((r) => r.id === currentRound?.id);
  const aq = boardState.active_question;
  const activeQuestion = aq ? findQuestion(game, aq.question_id) : undefined;
  const boardUrl = `/play/${session.id}`;

  // After each step, focus moves to the new step's heading, so a screen reader announces where the host is.
  const main = useRef<HTMLElement>(null);
  const step = `${session.status}/${boardState.screen}/${aq?.question_id}/${aq?.phase}/${aq?.picking_team_id}`;
  const firstStep = useRef(step);
  useEffect(() => {
    if (step === firstStep.current) return;
    firstStep.current = "";
    main.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  // Presses wait for the write before them, so a double tap on a phone cannot score twice.
  async function run(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } finally {
      setBusy(false);
    }
  }

  /** Any write that failed leaves the screen as it was and says so until a later write succeeds. */
  function saved(error: unknown) {
    setProblem(error ? SAVE_FAILED : null);
    return !error;
  }

  // The board state and any session fields go in one write, so the TV and the session never disagree.
  async function update(board: Partial<BoardState>, fields: Partial<Pick<GameSession, "status" | "current_round_id" | "ended_at">> = {}) {
    const merged = { ...boardState, ...board } as BoardState;
    const { error } = await supabase
      .from("game_sessions")
      .update({ ...fields, board_state: merged as unknown as Json })
      .eq("id", session.id);
    if (!saved(error)) return false;
    setSession((s) => ({ ...s, ...fields, board_state: merged }));
    return true;
  }

  async function selectQuestion(questionId: string) {
    const q = findQuestion(game, questionId);
    if (!q || boardState.revealed_questions.includes(questionId)) return;
    await update({
      screen: q.is_double ? "double_wager" : "question",
      active_question: {
        question_id: questionId,
        phase: q.is_double ? "wagering" : "showing",
        picking_team_id: null,
        answering_team_id: null,
        wager_amount: null,
        attempts: [],
        last_incorrect_event: null,
        last_incorrect_team_id: null,
        score_delta_event: null,
      },
    });
  }

  // Written to the board at once, so the TV names the team that is betting and its limit.
  async function pickDoubleTeam(teamId: string) {
    if (!aq) return;
    await update({ active_question: { ...aq, picking_team_id: teamId, answering_team_id: teamId } });
  }

  async function lockWager(wager: number) {
    if (!activeQuestion || !aq?.picking_team_id) return;
    const max = getMaxWager(activeQuestion, sessionTeams.find((st) => st.team_id === aq.picking_team_id)?.score ?? 0);
    await update({
      screen: "question",
      active_question: { ...aq, phase: "judging", wager_amount: Math.min(Math.max(wager, Math.min(5, max)), max) },
    });
  }

  // A double gets one answer from the team that picked it; a regular question stays open after a wrong answer.
  async function judge(teamId: string, isCorrect: boolean) {
    if (!activeQuestion || !aq) return;

    const delta = calcPointsDelta(activeQuestion, isCorrect, aq.wager_amount, game.wrong_answer_penalty);
    const { data: score, error } = await supabase.rpc("update_score_and_log_attempt", {
      p_session_id: session.id,
      p_question_id: activeQuestion.id,
      p_picking_team_id: aq.picking_team_id ?? teamId,
      p_answering_team_id: teamId,
      p_is_correct: isCorrect,
      p_points_delta: delta,
      p_wager_amount: aq.wager_amount,
    });
    if (!saved(error)) return;

    // A database without the newer score function returns nothing; the local sum is right for it.
    setSessionTeams((prev) => prev.map((st) => (st.team_id === teamId ? { ...st, score: score ?? st.score + delta } : st)));

    const eventId = Date.now().toString();
    const attempts = [...(aq.attempts ?? []), { team_id: teamId, correct: isCorrect }];
    const scoreEvent = delta !== 0 ? { team_id: teamId, delta, event_id: eventId } : null;

    await update(
      isCorrect || activeQuestion.is_double
        ? {
            screen: "question",
            revealed_questions: [...boardState.revealed_questions, activeQuestion.id],
            active_question: {
              ...aq, phase: "resolved", resolved_correct: isCorrect, answering_team_id: teamId, attempts,
              score_delta_event: scoreEvent,
            },
          }
        : {
            active_question: {
              ...aq, phase: "showing", attempts,
              last_incorrect_event: eventId, last_incorrect_team_id: teamId, score_delta_event: scoreEvent,
            },
          }
    );
  }

  async function skipQuestion() {
    if (!activeQuestion || !aq) return;
    await update({
      screen: "question",
      revealed_questions: [...boardState.revealed_questions, activeQuestion.id],
      active_question: { ...aq, phase: "skipped" },
    });
  }

  async function changeRound(index: number) {
    const round = game.rounds[index];
    if (round) await update({ screen: "board", active_question: null }, { current_round_id: round.id });
  }

  async function lockFinalBets(bets: Record<string, number>) {
    const rows = sessionTeams.map((st) => ({ session_id: session.id, team_id: st.team_id, wager_amount: bets[st.team_id] ?? 0 }));
    const { error } = await supabase.from("final_jeopardy_submissions").upsert(rows, { onConflict: "session_id,team_id" });
    if (!saved(error)) return;
    setFinalBets(Object.fromEntries(rows.map((r) => [r.team_id, r.wager_amount])));
    await update({ screen: "final_question" });
  }

  // Judging the same team again moves its score only by the difference (013_final_jeopardy_change_verdict.sql).
  async function judgeFinal(teamId: string, isCorrect: boolean) {
    const { data: score, error } = await supabase.rpc("judge_final_jeopardy", {
      p_session_id: session.id,
      p_team_id: teamId,
      p_is_correct: isCorrect,
    });
    if (!saved(error)) return;
    setSessionTeams((prev) => prev.map((st) => (st.team_id === teamId ? { ...st, score: score ?? st.score } : st)));
    setFinalVerdicts((v) => ({ ...v, [teamId]: isCorrect }));
  }

  async function endGame() {
    await update({ screen: "leaderboard" }, { status: "completed", ended_at: new Date().toISOString() });
  }

  function askEndGame() {
    confirm({
      title: "End the game and show final scores on the TV?",
      description: "Clues that are left stay unplayed, and the game can't be resumed.",
      confirm: "End game",
      cancel: "Keep playing",
      onConfirm: () => run(endGame),
    });
  }

  async function copyBoardLink() {
    try {
      await navigator.clipboard.writeText(new URL(boardUrl, window.location.origin).href);
      toast.success("Board link copied");
    } catch {
      toast.error("Couldn't copy the board link. Open the board and copy its address instead.");
    }
  }

  const scoreOf = (teamId: string) => sessionTeams.find((st) => st.team_id === teamId)?.score ?? 0;
  const roundLine =
    session.status === "completed"
      ? "Game over"
      : session.status === "final_jeopardy"
        ? "Final round"
        : `Round ${currentRoundIdx + 1} of ${game.rounds.length}`;

  return (
    <div aria-busy={busy || undefined} className="flex min-h-dvh flex-1 flex-col">
      <header className="sticky top-0 z-30 flex h-[52px] shrink-0 items-center gap-1 border-b border-line bg-ink-900 px-1">
        <Link href={`/admin/games/${game.id}`} className={buttonVariants({ variant: "ghost", className: "h-12 px-3" })}>
          <ArrowLeft aria-hidden />
          Editor
        </Link>
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <h1 className="max-w-full truncate font-russo text-lg leading-[22px] tracking-[0.04em] text-fg uppercase">{game.title}</h1>
          <p className="text-sm leading-5 font-semibold text-fg-2">{roundLine}</p>
        </div>
        <a
          href={boardUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open board in a new tab"
          className={buttonVariants({ variant: "ghost", className: "h-12 px-3" })}
        >
          <MonitorPlay aria-hidden />
          Board
        </a>
        <Menu.Root>
          <Menu.Trigger aria-label="More" className={buttonVariants({ variant: "ghost", size: "icon", className: "size-12" })}>
            <EllipsisVertical aria-hidden />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="end" sideOffset={4} className="z-50">
              <Menu.Popup className="min-w-56 origin-(--transform-origin) rounded-lg bg-card p-1 shadow-float transition-[transform,opacity] duration-150 ease-out data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
                <Menu.Item onClick={copyBoardLink} className={menuItem}>
                  Copy board link
                </Menu.Item>
                {session.status !== "completed" && (
                  <Menu.Item onClick={askEndGame} className={`${menuItem} text-incorrect`}>
                    End game
                  </Menu.Item>
                )}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </header>

      {(offline || problem) && (
        <p role="alert" className="flex items-start gap-2 border-b border-line bg-incorrect-tint px-4 py-3 text-sm font-semibold text-fg">
          <WifiOff aria-hidden className="mt-0.5 size-4 shrink-0 text-incorrect" />
          {offline ? "Not connected. Reconnecting… Changes you make won't save until then." : problem}
        </p>
      )}

      <main ref={main} className="flex flex-1 flex-col">
        {session.status === "completed" ? (
          <>
            <div className="flex flex-col gap-4 p-4">
              <Scores teams={game.teams} scoreOf={scoreOf} />
              <h2 tabIndex={-1} className="text-xl font-bold text-fg">
                Game over
              </h2>
              <p className="text-base font-medium text-fg-2">The TV shows the final scores.</p>
            </div>
            <ActionBar>
              <Link href={`/admin/games/${game.id}/sessions/${session.id}`} className={buttonVariants({ size: "touch" })}>
                See results
              </Link>
            </ActionBar>
          </>
        ) : session.status === "final_jeopardy" ? (
          <FinalJeopardyPanel
            teams={game.teams}
            scoreOf={scoreOf}
            screen={boardState.screen}
            question={game.final_jeopardy_question ?? null}
            bets={finalBets}
            verdicts={finalVerdicts}
            onLockBets={(bets) => run(() => lockFinalBets(bets))}
            onReveal={() => run(() => update({ screen: "final_reveal" }))}
            onJudge={(teamId, isCorrect) => run(() => judgeFinal(teamId, isCorrect))}
            onEnd={(unjudged) =>
              unjudged === 0
                ? run(endGame)
                : confirm({
                    title: `${unjudged === 1 ? "1 team isn't" : `${unjudged} teams aren't`} judged yet. Show final scores anyway?`,
                    description: "Teams you haven't judged keep their score as it is.",
                    confirm: "Show final scores",
                    cancel: "Keep judging",
                    onConfirm: () => run(endGame),
                  })
            }
          />
        ) : aq && activeQuestion ? (
          // A judged answer remounts the panel, so no team stays picked from before.
          <QuestionPanel
            key={`${aq.question_id}-${aq.attempts?.length ?? 0}`}
            game={game}
            question={activeQuestion}
            active={aq}
            scoreOf={scoreOf}
            onPickTeam={(teamId) => run(() => pickDoubleTeam(teamId))}
            onLockWager={(wager) => run(() => lockWager(wager))}
            onJudge={(teamId, isCorrect) => run(() => judge(teamId, isCorrect))}
            onSkip={() => run(skipQuestion)}
            onBackToBoard={() => run(() => update({ screen: "board", active_question: null }))}
          />
        ) : (
          <IdlePanel
            game={game}
            round={currentRound}
            roundIdx={currentRoundIdx}
            revealed={boardState.revealed_questions}
            scores={<Scores teams={game.teams} scoreOf={scoreOf} />}
            onSelectQuestion={(id) => run(() => selectQuestion(id))}
            onChangeRound={(index) => run(() => changeRound(index))}
            onStartFinal={
              game.final_jeopardy_enabled && game.final_jeopardy_question
                ? () =>
                    confirm({
                      title: "Start the final round?",
                      description: "The regular rounds end, and clues that are left stay unplayed.",
                      confirm: "Start final round",
                      cancel: "Keep playing",
                      variant: "primary",
                      onConfirm: () => run(() => update({ screen: "final_wager", active_question: null }, { status: "final_jeopardy" })),
                    })
                : undefined
            }
            onEndGame={askEndGame}
          />
        )}
      </main>
      {confirmDialog}
    </div>
  );
}

const menuItem =
  "flex h-12 cursor-default items-center rounded-md px-3 text-base font-semibold text-fg outline-none select-none data-highlighted:bg-ink-800";

/** Scores in the game's own team order, the same as the team buttons, so nobody moves under the host's thumb. */
function Scores({ teams, scoreOf }: { teams: GameWithRounds["teams"]; scoreOf: (teamId: string) => number }) {
  const scores = teams.map((t) => scoreOf(t.id));
  const top = Math.max(...scores);
  const leader = scores.filter((s) => s === top).length === 1 ? teams[scores.indexOf(top)]?.id : undefined;

  return (
    <ul aria-label="Scores" className="grid grid-cols-2 gap-2">
      {teams.map((t, i) => (
        <li key={t.id} className="flex min-w-0 flex-col gap-0.5 rounded-md border border-line bg-ink-850 px-3 py-2">
          <span className="flex min-w-0 items-center gap-2">
            <Swatch color={t.color} />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{t.name}</span>
            {t.id === leader && (
              <>
                <Trophy aria-hidden className="size-4 shrink-0 text-gold" />
                <span className="sr-only">Leader</span>
              </>
            )}
          </span>
          <span className={`font-russo text-xl leading-6 tabular-nums ${scores[i] < 0 ? "text-incorrect" : "text-gold"}`}>
            {formatDollars(scores[i])}
          </span>
        </li>
      ))}
    </ul>
  );
}
