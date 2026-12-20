"use client";

import { useState } from "react";
import { GameWithRounds, SessionTeamWithTeam, Question, BoardState } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDollars, getMaxWager } from "@/lib/game-utils";
import { CheckCircle2, XCircle, Square, Star, MinusCircle } from "lucide-react";

export default function QuestionPanel({
  game, question, active, sessionTeams,
  onConfirmWager, onJudge,
  onSkip, onCancel, onDismissResult,
}: {
  game: GameWithRounds;
  question: Question;
  active: NonNullable<BoardState["active_question"]>;
  sessionTeams: SessionTeamWithTeam[];
  onConfirmWager: (teamId: string, wager: number) => void;
  onJudge: (teamId: string, isCorrect: boolean) => void;
  onSkip: () => void;
  onCancel: () => void;
  onDismissResult: () => void;
}) {
  const [selectedPickerTeamId, setSelectedPickerTeamId] = useState<string | null>(null);
  const [currentGuesserTeamId, setCurrentGuesserTeamId] = useState<string | null>(null);
  const [wagerInput, setWagerInput] = useState<number>(0);

  const phase = active.phase;
  const isDouble = question.is_double;
  const attempts = active.attempts ?? [];
  const pickerId = active.picking_team_id;

  // Build attempt count per team
  const attemptCounts: Record<string, number> = {};
  for (const a of attempts) {
    attemptCounts[a.team_id] = (attemptCounts[a.team_id] ?? 0) + 1;
  }

  // Question info card (shown always)
  const questionCard = (
    <div className={`rounded-xl border overflow-hidden ${
      isDouble
        ? "bg-[#FFDB58]/8 border-[#FFDB58]/30 shadow-[0_0_20px_rgba(255,219,88,0.1)]"
        : "bg-[#0F1050] border-[#0A0A3E]"
    }`}>
      {question.image_url && (
        <div className="bg-black/40 flex items-center justify-center max-h-56 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={question.image_url} alt="Question image" className="w-full max-h-56 object-contain" />
        </div>
      )}
      <div className="p-5">
        {isDouble && (
          <div className="flex items-center gap-1.5 mb-3">
            <Star className="w-4 h-4 text-[#FFDB58] fill-[#FFDB58]" />
            <span className="text-sm font-russo text-[#FFDB58] uppercase tracking-widest">Double Points!</span>
          </div>
        )}
        <div className="font-russo text-2xl text-[#FFDB58] mb-2">${question.points}</div>
        <div className="text-sm font-chakra text-white/80 leading-relaxed">
          {question.text || "(No question text)"}
        </div>
        <div className="mt-3 pt-3 border-t border-white/10 text-xs font-chakra text-white/40">
          <span className="text-[#FFDB58]/60 font-russo uppercase tracking-wider text-[10px]">Answer: </span>
          {question.answer || "(No answer)"}
        </div>
      </div>
    </div>
  );

  // Resolved state
  if (phase === "resolved") {
    const isCorrect = active.resolved_correct;
    return (
      <div className="space-y-3">
        <div className={`rounded-xl p-5 border text-center ${
          isCorrect
            ? "bg-[#228B22]/10 border-[#228B22]/40"
            : "bg-[#E0115F]/10 border-[#E0115F]/40"
        }`}>
          <div className={`font-russo text-3xl uppercase tracking-widest mb-2 ${
            isCorrect ? "text-[#228B22]" : "text-[#E0115F]"
          }`}>
            {isCorrect ? "✓ Correct!" : "✗ Incorrect!"}
          </div>
          <div className="text-xs font-russo text-white/40 uppercase tracking-widest mb-2">Answer</div>
          <div className="text-lg font-chakra text-white font-semibold">
            {question.answer || "(No answer)"}
          </div>
        </div>
        <Button onClick={onDismissResult} className="w-full btn-gold h-11 rounded-lg font-russo uppercase tracking-widest text-sm">
          Back to Board
        </Button>
      </div>
    );
  }

  // Skipped state
  if (phase === "skipped") {
    return (
      <div className="space-y-3">
        <div className="rounded-xl p-5 border bg-[#808080]/10 border-[#808080]/40 text-center">
          <div className="font-russo text-2xl text-[#808080] uppercase tracking-widest mb-2">No Answer</div>
          <div className="text-xs font-russo text-white/40 uppercase tracking-widest mb-2">The answer was</div>
          <div className="text-lg font-chakra text-white font-semibold">
            {question.answer || "(No answer)"}
          </div>
        </div>
        <Button onClick={onDismissResult} className="w-full btn-gold h-11 rounded-lg font-russo uppercase tracking-widest text-sm">
          Back to Board
        </Button>
      </div>
    );
  }

  const pickerScore = sessionTeams.find((st) => st.team_id === selectedPickerTeamId)?.score ?? 0;
  const maxWager = getMaxWager(question, pickerScore);

  // Double: wager input phase
  if (isDouble && (phase === "wagering" || phase === "picking_team")) {
    return (
      <div className="space-y-3">
        {questionCard}
        <div className="j-card p-4 space-y-3">
          <h3 className="text-[10px] font-russo text-[#FFDB58]/60 uppercase tracking-widest">Set Wager</h3>

          <div className="space-y-2">
            <p className="text-xs text-white/40 font-chakra">Who picked this question?</p>
            <div className="grid grid-cols-2 gap-2">
              {game.teams.map((t) => (
                <button key={t.id}
                  onClick={() => setSelectedPickerTeamId(t.id)}
                  className={`py-2 px-3 rounded-lg border text-xs font-chakra font-medium transition-all ${
                    selectedPickerTeamId === t.id
                      ? "border-[#FFDB58]/40 bg-[#FFDB58]/10 text-[#FFDB58]"
                      : "border-white/10 text-white/50 hover:border-white/20"
                  }`}
                  style={{ borderLeftColor: t.color, borderLeftWidth: 3 }}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs text-white/40 font-chakra">Wager amount</p>
              <span className="text-xs text-[#FFDB58]/50 font-russo">Max: {formatDollars(maxWager)}</span>
            </div>
            <Input type="number" value={wagerInput}
              onChange={(e) => setWagerInput(parseInt(e.target.value) || 0)}
              min={5} max={maxWager} className="j-input h-9 font-russo text-[#FFDB58]" />
          </div>

          <Button onClick={() => selectedPickerTeamId && onConfirmWager(selectedPickerTeamId, wagerInput)} disabled={!selectedPickerTeamId || wagerInput < 5 || wagerInput > maxWager}
            className="w-full btn-gold h-10 rounded-lg font-russo disabled:opacity-40">
            Confirm Wager
          </Button>
        </div>
        <Button variant="ghost" onClick={onCancel}
          className="w-full text-white/25 hover:text-white/50 text-xs font-chakra">
          <Square className="w-3 h-3 mr-1.5" />
          Cancel / Return to Board
        </Button>
      </div>
    );
  }

  // Double: judging phase (single attempt)
  if (isDouble && phase === "judging") {
    return (
      <div className="space-y-3">
        {questionCard}
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => pickerId && onJudge(pickerId, true)}
            className="h-16 bg-[#228B22]/20 hover:bg-[#228B22]/30 text-[#228B22] border border-[#228B22]/40 font-russo text-lg uppercase tracking-widest gap-2">
            <CheckCircle2 className="w-5 h-5" />
            Correct
          </Button>
          <Button onClick={() => pickerId && onJudge(pickerId, false)}
            className="h-16 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/40 font-russo text-lg uppercase tracking-widest gap-2">
            <XCircle className="w-5 h-5" />
            Wrong
          </Button>
        </div>
        <Button variant="ghost" onClick={onCancel}
          className="w-full text-white/25 hover:text-white/50 text-xs font-chakra">
          <Square className="w-3 h-3 mr-1.5" />
          Cancel / Return to Board
        </Button>
      </div>
    );
  }

  // Normal question: multi-attempt flow
  return (
    <div className="space-y-3">
      {questionCard}

      {/* Attempt log */}
      {attempts.length > 0 && (
        <div className="j-card p-3">
          <h3 className="text-[9px] font-russo text-white/30 uppercase tracking-widest mb-2">Attempts this question</h3>
          <div className="space-y-1">
            {game.teams.filter((t) => attemptCounts[t.id]).map((t) => (
              <div key={t.id} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: t.color }} />
                <span className="text-xs text-white/60 font-chakra flex-1">{t.name}</span>
                <span className="text-xs text-[#E0115F]/70 font-russo">
                  ✗ ×{attemptCounts[t.id]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Who is guessing? */}
      <div className="j-card p-4 space-y-3">
        <p className="text-[10px] font-russo text-white/40 uppercase tracking-widest">Who is guessing?</p>
        <div className="grid grid-cols-2 gap-2">
          {game.teams.map((t) => (
            <button key={t.id}
              onClick={() => setCurrentGuesserTeamId(currentGuesserTeamId === t.id ? null : t.id)}
              className={`py-2 px-3 rounded-lg border text-xs font-chakra font-medium transition-all text-left ${
                currentGuesserTeamId === t.id
                  ? "border-[#FFDB58]/40 bg-[#FFDB58]/10 text-[#FFDB58]"
                  : "border-white/10 text-white/50 hover:border-white/20"
              }`}
              style={{ borderLeftColor: t.color, borderLeftWidth: 3 }}
            >
              <span>{t.name}</span>
              {attemptCounts[t.id] ? (
                <span className="ml-1.5 text-[#E0115F]/60 text-[10px]">✗{attemptCounts[t.id]}</span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* Judge buttons */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          onClick={() => currentGuesserTeamId && onJudge(currentGuesserTeamId, true)}
          disabled={!currentGuesserTeamId}
          className="h-16 bg-[#228B22]/20 hover:bg-[#228B22]/30 text-[#228B22] border border-[#228B22]/40 font-russo text-lg uppercase tracking-widest gap-2 disabled:opacity-30"
        >
          <CheckCircle2 className="w-5 h-5" />
          Correct
        </Button>
        <Button
          onClick={() => currentGuesserTeamId && onJudge(currentGuesserTeamId, false)}
          disabled={!currentGuesserTeamId}
          className="h-16 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/40 font-russo text-lg uppercase tracking-widest gap-2 disabled:opacity-30"
        >
          <XCircle className="w-5 h-5" />
          Wrong
        </Button>
      </div>

      {/* Skip */}
      <Button variant="ghost" onClick={onSkip}
        className="w-full h-10 text-[#808080]/60 hover:text-[#808080] text-xs font-chakra border border-white/5 hover:border-white/10 gap-1.5">
        <MinusCircle className="w-3.5 h-3.5" />
        Skip — No Answer (reveal answer, no points awarded)
      </Button>

      <Button variant="ghost" onClick={onCancel}
        className="w-full text-white/25 hover:text-white/50 text-xs font-chakra">
        <Square className="w-3 h-3 mr-1.5" />
        Cancel / Return to Board
      </Button>
    </div>
  );
}
