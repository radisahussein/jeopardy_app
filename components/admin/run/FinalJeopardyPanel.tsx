import { SessionTeamWithTeam, BoardState } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDollars } from "@/lib/game-utils";
import { Star } from "lucide-react";

export default function FinalJeopardyPanel({
  sessionTeams, boardState, finalWagers, setFinalWagers,
  onSubmitWagers, onJudge, onReveal, onEnd, finalQuestion, finalVerdicts,
}: {
  sessionTeams: SessionTeamWithTeam[];
  boardState: BoardState;
  finalWagers: Record<string, number>;
  setFinalWagers: (w: Record<string, number>) => void;
  onSubmitWagers: () => void;
  onJudge: (teamId: string, isCorrect: boolean) => void;
  onReveal: () => void;
  onEnd: () => void;
  finalQuestion: { category: string; text: string; answer: string } | null;
  finalVerdicts: Record<string, boolean>;
}) {
  const screen = boardState.screen;

  return (
    <div className="space-y-3">
      <div className="j-card p-4 border-[#FFDB58]/20 bg-[#FFDB58]/5">
        <div className="flex items-center gap-2 mb-1">
          <Star className="w-4 h-4 text-[#FFDB58] fill-[#FFDB58]" />
          <span className="font-russo text-[#FFDB58] uppercase tracking-widest text-sm">Final Jeopardy</span>
          {finalQuestion && (
            <span className="text-[10px] font-chakra text-[#FFDB58]/50 ml-1">— {finalQuestion.category}</span>
          )}
        </div>
        <p className="text-xs text-[#FFDB58]/50 font-chakra">
          {screen === "final_wager" && "Collect wagers from all teams, then submit."}
          {screen === "final_question" && "Question shown on board. Click Reveal when ready to judge."}
          {screen === "final_reveal" && "Judge each team's answer below."}
        </p>
      </div>

      {/* Admin-only question reference */}
      {finalQuestion && (screen === "final_question" || screen === "final_reveal") && (
        <div className="j-card p-4 border-[#FFDB58]/15">
          <div className="text-[9px] font-russo text-white/30 uppercase tracking-widest mb-2">Question (admin only)</div>
          <p className="text-sm font-chakra text-white/80 leading-relaxed mb-3">{finalQuestion.text}</p>
          <div className="pt-2.5 border-t border-white/8">
            <span className="text-[9px] font-russo text-[#FFDB58]/50 uppercase tracking-wider">Answer: </span>
            <span className="text-sm font-chakra text-white/70">{finalQuestion.answer}</span>
          </div>
        </div>
      )}

      {screen === "final_wager" && (
        <div className="j-card p-4 space-y-3">
          <h3 className="text-[10px] font-russo text-[#FFDB58]/60 uppercase tracking-widest">Team Wagers</h3>
          {sessionTeams.map((st) => (
            <div key={st.id} className="flex items-center gap-3">
              <div className="flex items-center gap-2 flex-1">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: st.team?.color }} />
                <span className="text-sm text-white/70 font-chakra">{st.team?.name}</span>
                <span className="text-xs text-white/30 font-russo">{formatDollars(st.score)}</span>
              </div>
              <Input type="number" value={finalWagers[st.team_id] ?? ""}
                onChange={(e) => setFinalWagers({ ...finalWagers, [st.team_id]: parseInt(e.target.value) || 0 })}
                placeholder="0" className="j-input h-8 w-24 text-sm font-russo text-[#FFDB58]"
                min={0} max={Math.max(st.score, 0)} />
            </div>
          ))}
          <Button onClick={onSubmitWagers} className="w-full btn-gold h-10 rounded-lg font-russo uppercase tracking-wider">
            Submit Wagers & Show Question
          </Button>
        </div>
      )}

      {screen === "final_question" && (
        <Button onClick={onReveal} className="w-full h-14 btn-gold rounded-lg font-russo text-base uppercase tracking-widest gap-2">
          <Star className="w-4 h-4 fill-current" />
          Reveal Answers & Judge
        </Button>
      )}

      {screen === "final_reveal" && (
        <div className="j-card p-4 space-y-2.5">
          <h3 className="text-[10px] font-russo text-[#FFDB58]/60 uppercase tracking-widest">Judge Each Team</h3>
          {sessionTeams.map((st) => (
            <div key={st.id} className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0">
              <div className="flex items-center gap-2 flex-1">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: st.team?.color }} />
                <span className="text-sm text-white/70 font-chakra">{st.team?.name}</span>
                <span className="text-xs text-[#FFDB58]/40 font-russo">
                  bet {formatDollars(finalWagers[st.team_id] ?? 0)}
                </span>
              </div>
              {st.team_id in finalVerdicts ? (
                <span className={`text-xs font-russo uppercase tracking-wider ${finalVerdicts[st.team_id] ? "text-[#228B22]" : "text-red-400"}`}>
                  {finalVerdicts[st.team_id] ? "✓ Correct" : "✗ Wrong"}
                </span>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => onJudge(st.team_id, true)}
                    className="h-8 w-8 p-0 bg-[#228B22]/20 hover:bg-[#228B22]/30 text-[#228B22] border border-[#228B22]/30 text-sm font-russo">✓</Button>
                  <Button size="sm" onClick={() => onJudge(st.team_id, false)}
                    className="h-8 w-8 p-0 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 text-sm font-russo">✗</Button>
                </div>
              )}
            </div>
          ))}
          <Button onClick={onEnd} className="w-full btn-gold h-10 rounded-lg font-russo uppercase tracking-wider mt-1">
            End Game & Show Leaderboard
          </Button>
        </div>
      )}
    </div>
  );
}
