"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { GameWithRounds, GameSession, SessionTeam, SessionTeamWithTeam, BoardState, Json } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatDollars, calcPointsDelta, getMaxWager, clampFinalWager, findQuestion } from "@/lib/game-utils";
import { ExternalLink, Trophy } from "lucide-react";
import IdlePanel from "./run/IdlePanel";
import QuestionPanel from "./run/QuestionPanel";
import FinalJeopardyPanel from "./run/FinalJeopardyPanel";

type Props = {
  session: GameSession;
  game: GameWithRounds;
  initialSessionTeams: SessionTeamWithTeam[];
};

export default function RunPanel({ session: initialSession, game, initialSessionTeams }: Props) {
  const supabase = createClient();

  const [session, setSession] = useState(initialSession);
  const [sessionTeams, setSessionTeams] = useState(initialSessionTeams);
  const [finalWagers, setFinalWagers] = useState<Record<string, number>>({});
  const [finalVerdicts, setFinalVerdicts] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  // Hydrate finalWagers and verdicts from DB when entering/resuming final jeopardy
  useEffect(() => {
    if (session.status !== "final_jeopardy") return;
    supabase
      .from("final_jeopardy_submissions")
      .select("team_id, wager_amount, is_correct")
      .eq("session_id", session.id)
      .then(({ data }) => {
        if (data && data.length > 0) {
          setFinalWagers(Object.fromEntries(data.map((d) => [d.team_id, d.wager_amount])));
          setFinalVerdicts(Object.fromEntries(data.filter((d) => d.is_correct !== null).map((d) => [d.team_id, d.is_correct!])));
        }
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
        if (status !== "SUBSCRIBED") return;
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

  const activeQuestion = boardState.active_question
    ? findQuestion(game, boardState.active_question.question_id)
    : null;

  // The controls stay disabled until the press before finishes: a double tap on a phone used to score twice.
  async function run(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    try { await work(); } finally { setBusy(false); }
  }

  // The board state and any session fields go in one write, so the TV and the session never disagree.
  async function update(board: Partial<BoardState>, fields: Partial<Pick<GameSession, "status" | "current_round_id" | "ended_at">> = {}) {
    const merged = { ...boardState, ...board } as BoardState;
    const { error } = await supabase
      .from("game_sessions")
      .update({ ...fields, board_state: merged as unknown as Json })
      .eq("id", session.id);

    if (error) { toast.error("Failed to update board"); return false; }
    setSession((s) => ({ ...s, ...fields, board_state: merged }));
    return true;
  }

  async function selectQuestion(questionId: string) {
    const q = findQuestion(game, questionId);
    if (!q) return;

    if (boardState.revealed_questions.includes(questionId)) {
      toast.error("Question already revealed");
      return;
    }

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

  async function confirmWager(teamId: string, wager: number) {
    if (!activeQuestion) return;
    const maxWager = getMaxWager(
      activeQuestion,
      sessionTeams.find((st) => st.team_id === teamId)?.score ?? 0
    );
    const finalWager = Math.min(Math.max(wager, 5), maxWager);

    await update({
      screen: "question",
      active_question: {
        ...boardState.active_question!,
        phase: "judging",
        picking_team_id: teamId,
        answering_team_id: teamId,
        wager_amount: finalWager,
      },
    });
  }

  // A double gets one answer from the team that picked it; a regular question stays open after a wrong answer.
  async function judge(teamId: string, isCorrect: boolean) {
    const aq = boardState.active_question;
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
    if (error) { toast.error("Failed to record answer"); return; }

    // A database without the newer score function returns nothing; the local sum is right for it.
    setSessionTeams((prev) =>
      prev.map((st) => st.team_id === teamId ? { ...st, score: score ?? st.score + delta } : st)
    );

    const eventId = Date.now().toString();
    const attempts = [...(aq.attempts ?? []), { team_id: teamId, correct: isCorrect }];
    const scoreEvent = delta !== 0 ? { team_id: teamId, delta, event_id: eventId } : null;
    const resolved = isCorrect || activeQuestion.is_double;

    await update(resolved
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
        });

    const teamName = game.teams.find((t) => t.id === teamId)?.name ?? "Team";
    if (isCorrect) toast.success(`+${formatDollars(delta)} for ${teamName}`);
    else toast.error(delta !== 0 ? `${teamName} wrong — ${formatDollars(Math.abs(delta))} deducted` : `${teamName} wrong`);
  }

  // Skip — no one answered, show answer without verdict
  async function skipQuestion() {
    if (!activeQuestion || !boardState.active_question) return;
    const newRevealed = [...boardState.revealed_questions, activeQuestion.id];
    await update({
      screen: "question",
      revealed_questions: newRevealed,
      active_question: {
        ...boardState.active_question,
        phase: "skipped",
      },
    });
  }

  async function dismissResult() {
    await update({ screen: "board", active_question: null });
  }

  async function cancelQuestion() {
    await update({ screen: "board", active_question: null });
  }

  async function changeRound(direction: "next" | "prev") {
    const newIdx = direction === "next" ? currentRoundIdx + 1 : currentRoundIdx - 1;
    if (newIdx < 0 || newIdx >= game.rounds.length) return;

    const newRound = game.rounds[newIdx];
    if (await update({ screen: "board", active_question: null }, { current_round_id: newRound.id })) {
      toast.success(`Switched to ${newRound.name}`);
    }
  }

  async function startFinalJeopardy() {
    if (!confirm("Start Final Jeopardy? The regular rounds end and cannot be resumed.")) return;
    await update({ screen: "final_wager", active_question: null }, { status: "final_jeopardy" });
  }

  async function submitFinalJeopardy() {
    const rows = sessionTeams.map((st) => ({
      session_id: session.id,
      team_id: st.team_id,
      wager_amount: clampFinalWager(finalWagers[st.team_id] ?? 0, st.score),
    }));
    const { error } = await supabase
      .from("final_jeopardy_submissions")
      .upsert(rows, { onConflict: "session_id,team_id" });
    if (error) { toast.error("Failed to save wagers"); return; }

    setFinalWagers(Object.fromEntries(rows.map((r) => [r.team_id, r.wager_amount])));
    if (await update({ screen: "final_question" })) toast.success("Wagers submitted. Show the question!");
  }

  async function judgeFinalJeopardy(teamId: string, isCorrect: boolean) {
    const { data: score, error } = await supabase.rpc("judge_final_jeopardy", {
      p_session_id: session.id,
      p_team_id: teamId,
      p_is_correct: isCorrect,
    });
    if (error) { toast.error(error.message); return; }

    setSessionTeams((prev) => prev.map((st) => st.team_id === teamId ? { ...st, score } : st));
    setFinalVerdicts((v) => ({ ...v, [teamId]: isCorrect }));
    const wager = finalWagers[teamId] ?? 0;
    toast.success(isCorrect ? `Correct! +$${wager}` : `Wrong! -$${wager}`);
  }

  async function endGame() {
    if (await update({ screen: "leaderboard" }, { status: "completed", ended_at: new Date().toISOString() })) {
      toast.success("Game ended! Leaderboard is shown.");
    }
  }

  const sortedSessionTeams = [...sessionTeams].sort((a, b) => b.score - a.score);

  return (
    <div className="max-w-2xl mx-auto pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-russo text-lg text-white uppercase tracking-widest">{game.title}</h1>
          <p className="text-xs text-white/40 font-chakra mt-0.5">{currentRound?.name ?? "No round"}</p>
        </div>
        <a href={`/play/${session.id}`} target="_blank" rel="noopener noreferrer">
          <Button variant="ghost" size="sm" className="gap-1.5 text-xs font-chakra text-white/40 hover:text-[#FFDB58] hover:bg-[#FFDB58]/5 border border-white/10 hover:border-[#FFDB58]/20">
            <ExternalLink className="w-3.5 h-3.5" />
            Board
          </Button>
        </a>
      </div>

      {/* Score cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5">
        {sortedSessionTeams.map((st, i) => (
          <div key={st.id} className="j-card p-3.5 relative overflow-hidden hover:border-[#FFDB58]/20 transition-all">
            <div className="absolute top-0 left-0 w-[3px] h-full rounded-r" style={{ backgroundColor: st.team?.color }} />
            <div className="pl-2.5">
              {i === 0 && <Trophy className="w-3 h-3 text-[#FFDB58] mb-1.5" />}
              <div className="font-russo text-xl text-[#FFDB58]">{formatDollars(st.score)}</div>
              <div className="text-[10px] text-white/40 truncate font-chakra uppercase tracking-wider mt-0.5">{st.team?.name}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main control area */}
      <fieldset disabled={busy} className="min-w-0">
      {session.status === "completed" ? (
        <div className="j-card p-6 text-center border-[#228B22]/20">
          <Trophy className="w-8 h-8 text-[#228B22] mx-auto mb-2" />
          <p className="font-russo text-[#228B22] uppercase tracking-widest text-base">Game Complete!</p>
          <p className="text-sm text-white/40 font-chakra mt-1">Leaderboard shown on board.</p>
          <a href={`/play/${session.id}/final`} target="_blank" rel="noopener noreferrer">
            <Button className="mt-4 bg-[#228B22]/20 hover:bg-[#228B22]/30 text-[#228B22] border border-[#228B22]/30 gap-2 font-chakra" size="sm">
              <ExternalLink className="w-3.5 h-3.5" />
              View Leaderboard
            </Button>
          </a>
        </div>
      ) : session.status === "final_jeopardy" ? (
        <FinalJeopardyPanel
          sessionTeams={sessionTeams}
          boardState={boardState}
          finalWagers={finalWagers}
          setFinalWagers={setFinalWagers}
          onSubmitWagers={() => run(submitFinalJeopardy)}
          onJudge={(teamId, isCorrect) => run(() => judgeFinalJeopardy(teamId, isCorrect))}
          onReveal={() => run(() => update({ screen: "final_reveal" }))}
          onEnd={() => run(endGame)}
          finalQuestion={game.final_jeopardy_question ?? null}
          finalVerdicts={finalVerdicts}
        />
      ) : boardState.active_question ? (
        // A new question or a judged answer remounts the panel, so no team stays picked from before.
        activeQuestion && (
          <QuestionPanel
            key={`${boardState.active_question.question_id}-${boardState.active_question.attempts?.length ?? 0}`}
            game={game}
            question={activeQuestion}
            active={boardState.active_question}
            sessionTeams={sessionTeams}
            onConfirmWager={(teamId, wager) => run(() => confirmWager(teamId, wager))}
            onJudge={(teamId, isCorrect) => run(() => judge(teamId, isCorrect))}
            onSkip={() => run(skipQuestion)}
            onCancel={() => run(cancelQuestion)}
            onDismissResult={() => run(dismissResult)}
          />
        )
      ) : (
        <IdlePanel
          game={game}
          currentRound={currentRound}
          boardState={boardState}
          roundIdx={currentRoundIdx}
          onSelectQuestion={(id) => run(() => selectQuestion(id))}
          onNextRound={() => run(() => changeRound("next"))}
          onPrevRound={() => run(() => changeRound("prev"))}
          onStartFinal={game.final_jeopardy_enabled && game.final_jeopardy_question ? () => run(startFinalJeopardy) : undefined}
          onEndGame={() => run(endGame)}
        />
      )}
      </fieldset>
    </div>
  );
}
