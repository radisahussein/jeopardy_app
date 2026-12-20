"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { GameWithRounds } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Play, Copy, ExternalLink } from "lucide-react";

export default function SessionLauncher({ game }: { game: GameWithRounds }) {
  const router = useRouter();
  const supabase = createClient();
  const [sessionModal, setSessionModal] = useState<{ runUrl: string; boardUrl: string } | null>(null);
  const [launchingSession, setLaunchingSession] = useState(false);

  async function startSession() {
    if (game.teams.length < 2) {
      toast.error("Add at least 2 teams before starting a session");
      return;
    }
    setLaunchingSession(true);
    try {
      const { data: session, error } = await supabase
        .from("game_sessions")
        .insert({
          game_id: game.id,
          current_round_id: game.rounds[0]?.id ?? null,
          board_state: {
            screen: "board" as const,
            revealed_questions: [] as string[],
            active_question: null,
          },
        })
        .select()
        .single();

      if (error || !session) throw error ?? new Error("Failed to create session");

      const teamRows = game.teams.map((t) => ({ session_id: session.id, team_id: t.id, score: 0 }));
      const { error: teamsError } = await supabase.from("session_teams").insert(teamRows);
      if (teamsError) {
        // A session without teams cannot be scored; do not leave it behind.
        await supabase.from("game_sessions").delete().eq("id", session.id);
        throw teamsError;
      }

      const origin = window.location.origin;
      const runUrl = `${origin}/admin/games/${game.id}/run/${session.id}`;
      const boardUrl = `${origin}/play/${session.id}`;

      setSessionModal({ runUrl, boardUrl });
    } catch {
      toast.error("Failed to start session");
    } finally {
      setLaunchingSession(false);
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  }

  return (
    <>
      <Button
        onClick={startSession}
        disabled={launchingSession || game.rounds.length === 0}
        title={game.teams.length < 2 ? "Add at least 2 teams first" : undefined}
        className="btn-gold h-9 px-4 gap-2 text-sm rounded-lg disabled:opacity-40"
      >
        <Play className="w-4 h-4" />
        {launchingSession ? "Starting..." : "Start Session"}
      </Button>

      {sessionModal && (
        <Dialog open onOpenChange={(open) => { if (!open) setSessionModal(null); }}>
          <DialogContent className="max-w-lg bg-[#0F1050] border-white/10 text-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#228B22]/20 border border-[#228B22]/30 flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 text-[#228B22] fill-[#228B22]" />
                </div>
                <span className="font-russo text-white uppercase tracking-widest text-base">Session Live!</span>
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <p className="text-sm text-white/40 font-chakra">Open these URLs on the correct devices.</p>
              <div className="space-y-3">
                <UrlCard label="Presentation Board (TV / Main Screen)" url={sessionModal.boardUrl} onCopy={() => copyToClipboard(sessionModal.boardUrl)} />
                <UrlCard label="Host Controls (Phone / Second Device)" url={sessionModal.runUrl} onCopy={() => copyToClipboard(sessionModal.runUrl)} />
              </div>
              <div className="flex items-center justify-between pt-2">
                <Button variant="ghost" onClick={() => setSessionModal(null)} className="text-white/40 hover:text-white font-chakra">Close</Button>
                <Button
                  onClick={() => { setSessionModal(null); router.push(sessionModal.runUrl); }}
                  className="btn-gold h-9 px-5 rounded-lg text-sm gap-2"
                >
                  Open Host Controls
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function UrlCard({ label, url, onCopy }: { label: string; url: string; onCopy: () => void }) {
  return (
    <div className="rounded-xl p-3 bg-white/4 border border-white/8">
      <div className="text-[10px] font-russo text-[#FFDB58]/60 uppercase tracking-widest mb-2">{label}</div>
      <div className="flex items-center gap-2">
        <code className="text-xs text-white/60 flex-1 break-all font-chakra bg-black/30 rounded px-2 py-1">{url}</code>
        <Button variant="ghost" size="sm" onClick={onCopy} className="h-7 w-7 p-0 flex-shrink-0 text-white/30 hover:text-[#FFDB58]">
          <Copy className="w-3.5 h-3.5" />
        </Button>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 flex-shrink-0 text-white/30 hover:text-[#FFDB58]">
            <ExternalLink className="w-3.5 h-3.5" />
          </Button>
        </a>
      </div>
    </div>
  );
}
