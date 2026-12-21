"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, ExternalLink, LoaderCircle, Play } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { launchBlocker } from "@/lib/game-utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Rounds must be in play order: the session opens on the first one. */
type LaunchableGame = { id: string; teams: { id: string }[]; rounds: { id: string }[] };

export default function SessionLauncher({ game, className }: { game: LaunchableGame; className?: string }) {
  const router = useRouter();
  const reasonId = useId();
  // The links outlive open so the dialog keeps its content while it closes.
  const [links, setLinks] = useState<{ run: string; board: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [launching, setLaunching] = useState(false);
  const reason = launchBlocker(game);

  async function launch() {
    setLaunching(true);
    const supabase = createClient();
    try {
      const { data: session, error } = await supabase
        .from("game_sessions")
        .insert({
          game_id: game.id,
          current_round_id: game.rounds[0].id,
          board_state: { screen: "board" as const, revealed_questions: [] as string[], active_question: null },
        })
        .select("id")
        .single();
      if (error || !session) throw error ?? new Error("no session");

      const teamRows = game.teams.map((t) => ({ session_id: session.id, team_id: t.id, score: 0 }));
      const { error: teamsError } = await supabase.from("session_teams").insert(teamRows);
      if (teamsError) {
        // A session without teams cannot be scored; do not leave it behind.
        await supabase.from("game_sessions").delete().eq("id", session.id);
        throw teamsError;
      }

      const origin = window.location.origin;
      setLinks({ run: `${origin}/admin/games/${game.id}/run/${session.id}`, board: `${origin}/play/${session.id}` });
      setOpen(true);
    } catch {
      toast.error("Couldn't start the game. Try again.");
    } finally {
      setLaunching(false);
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${className ?? ""}`}>
      <Button
        onClick={launch}
        disabled={launching || reason !== null}
        aria-busy={launching || undefined}
        aria-describedby={reason ? reasonId : undefined}
        className="w-full"
      >
        {launching ? <LoaderCircle aria-hidden className="motion-safe:animate-spin" /> : <Play aria-hidden />}
        {launching ? "Launching…" : "Launch game"}
      </Button>
      {reason && (
        <p id={reasonId} className="text-xs text-fg-3">
          {reason}
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        {links && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Your game is live</DialogTitle>
              <DialogDescription>Open the board on the TV and the host controls on your phone.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4">
              <GameLink label="Board, for the TV" url={links.board} />
              <GameLink label="Host controls, for your phone" url={links.run} />
            </div>
            <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Close
              </Button>
              <Button onClick={() => router.push(links.run)}>Open host controls</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function GameLink({ label, url }: { label: string; url: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link. Select it and copy it by hand.");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-fg-2">{label}</p>
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 rounded-md border border-line bg-ink-900 px-3 py-2 text-sm break-all text-fg select-all">
          {url}
        </p>
        <Button variant="ghost" size="icon" onClick={copy} aria-label={`Copy link: ${label}`}>
          <Copy aria-hidden />
        </Button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open in a new tab: ${label}`}
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <ExternalLink aria-hidden />
        </a>
      </div>
    </div>
  );
}
