import { GameWithRounds, BoardState } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ChevronRight, ChevronLeft, Star, Flag } from "lucide-react";

export default function IdlePanel({
  game, currentRound, boardState, roundIdx,
  onSelectQuestion, onNextRound, onPrevRound, onStartFinal, onEndGame,
}: {
  game: GameWithRounds;
  currentRound: typeof game.rounds[0] | undefined;
  boardState: BoardState;
  roundIdx: number;
  onSelectQuestion: (id: string) => void;
  onNextRound: () => void;
  onPrevRound: () => void;
  onStartFinal?: () => void;
  onEndGame: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-card p-4 text-center">
        <p className="text-xs text-white/40">Tap a question tile below to activate it on the board.</p>
      </div>

      {currentRound && (
        <div className="rounded-lg border bg-card p-4 space-y-3">
          <h3 className="text-[10px] font-russo text-[#FFDB58]/60 uppercase tracking-widest">{currentRound.name}</h3>
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(currentRound.categories.length, 3)}, minmax(0, 1fr))` }}>
            {currentRound.categories.map((cat) => (
              <div key={cat.id}>
                <div className="text-[9px] font-russo text-white/40 uppercase tracking-wider text-center mb-1.5 truncate">{cat.name}</div>
                <div className="space-y-1">
                  {cat.questions.map((q) => {
                    const revealed = boardState.revealed_questions.includes(q.id);
                    return (
                      <button key={q.id} disabled={revealed} onClick={() => onSelectQuestion(q.id)}
                        className={`w-full py-2 rounded-lg text-xs font-russo transition-all ${
                          revealed
                            ? "bg-white/3 text-white/15 cursor-not-allowed line-through"
                            : "bg-[#0A0A3E] text-[#FFDB58] hover:bg-[#1E2FA0] hover:shadow-[0_0_10px_rgba(255,219,88,0.2)]"
                        }`}
                      >
                        {q.is_double && <Star className="w-2.5 h-2.5 inline mr-0.5 fill-current" />}
                        ${q.points}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg border bg-card p-3 flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onPrevRound} disabled={roundIdx <= 0}
          className="gap-1 text-xs text-white/40 hover:text-white hover:bg-white/5 disabled:opacity-20">
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </Button>

        <div className="flex items-center gap-2">
          {onStartFinal && (
            <Button variant="ghost" size="sm" onClick={onStartFinal}
              className="gap-1 text-xs font-russo text-[#FFDB58]/60 hover:text-[#FFDB58] hover:bg-[#FFDB58]/10 border border-[#FFDB58]/20 uppercase tracking-wider">
              <Star className="w-3 h-3 fill-current" />
              Final
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onEndGame}
            className="gap-1 text-xs text-red-400/60 hover:text-red-400 hover:bg-red-500/10 border border-red-500/20 disabled:opacity-20">
            <Flag className="w-3.5 h-3.5" />
            End
          </Button>
        </div>

        <Button variant="ghost" size="sm" onClick={onNextRound} disabled={roundIdx >= game.rounds.length - 1}
          className="gap-1 text-xs text-white/40 hover:text-white hover:bg-white/5 disabled:opacity-20">
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}
