"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, LoaderCircle, Play } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { launchBlocker } from "@/lib/game-utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Rounds must be in play order: the session opens on the first one. */
type LaunchableGame = { id: string; teams: { id: string }[]; rounds: { id: string }[] };

export default function SessionLauncher({ game, className }: { game: LaunchableGame; className?: string }) {
  const router = useRouter();
  const noteId = useId();
  // The links outlive open so the dialog keeps its content while it closes.
  const [links, setLinks] = useState<{ run: string; board: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [failed, setFailed] = useState(false);
  const reason = launchBlocker(game);

  async function launch() {
    setLaunching(true);
    setFailed(false);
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
      setFailed(true);
    } finally {
      setLaunching(false);
    }
  }

  const note = reason ?? (failed ? "Couldn't start the game. Check the connection and try again." : null);

  return (
    <div className={`flex flex-col gap-2 ${className ?? ""}`}>
      <Button
        onClick={launch}
        disabled={launching || reason !== null}
        aria-busy={launching || undefined}
        aria-describedby={note ? noteId : undefined}
        className="w-full"
      >
        {launching ? <LoaderCircle aria-hidden className="motion-safe:animate-spin" /> : <Play aria-hidden />}
        {launching ? "Launching…" : "Launch game"}
      </Button>
      {note && (
        <p id={noteId} role={failed ? "alert" : undefined} className={`text-sm ${failed && !reason ? "font-semibold text-incorrect" : "text-fg-2"}`}>
          {note}
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        {links && (
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Your game is live</DialogTitle>
              <DialogDescription>Two screens run it: the TV everyone watches, and your phone.</DialogDescription>
            </DialogHeader>
            <ol className="flex flex-col gap-5">
              <Job step={1} title="Show the board on the TV" url={links.board} name="board link">
                <a
                  href={links.board}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  <ExternalLink aria-hidden />
                  Open board
                </a>
              </Job>
              <Job step={2} title="Run the game from your phone" url={links.run} name="host link" />
            </ol>
            <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setOpen(false)}>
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

/** One numbered job with its link, readable in full, and a copy button that says what happened beside it. */
function Job({
  step, title, url, name, children,
}: {
  step: number;
  title: string;
  url: string;
  /** What the link is, for the copy button's name: "board link". */
  name: string;
  children?: React.ReactNode;
}) {
  const linkRef = useRef<HTMLParagraphElement>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (copy !== "copied") return;
    const timer = setTimeout(() => setCopy("idle"), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopy("copied");
    } catch {
      // Selecting the text leaves the host one keystroke from copying it themselves.
      const selection = window.getSelection();
      if (linkRef.current && selection) selection.selectAllChildren(linkRef.current);
      setCopy("failed");
    }
  }

  return (
    <li className="flex flex-col gap-2">
      <h3 className="text-base font-bold text-fg">
        {step}. {title}
      </h3>
      <p
        ref={linkRef}
        className="rounded-md border border-line bg-ink-800 px-3 py-2 font-mono text-sm break-all text-fg select-all"
      >
        {url}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={copyLink} aria-label={`Copy ${name}`}>
          {copy === "copied" ? <Check aria-hidden className="text-correct" /> : <Copy aria-hidden />}
          {copy === "copied" ? "Copied" : "Copy link"}
        </Button>
        {children}
        <span aria-live="polite" className="text-sm font-semibold text-incorrect">
          {copy === "failed" ? "Couldn't copy. Select the link and copy it." : copy === "copied" ? <span className="sr-only">Copied</span> : ""}
        </span>
      </div>
    </li>
  );
}
