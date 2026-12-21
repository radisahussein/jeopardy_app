import type { Metadata } from "next";
import Link from "next/link";
import { ChartColumn, CircleMinus, Download, Flag, Pencil, Play, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { GameSession } from "@/lib/types";
import { launchBlocker } from "@/lib/game-utils";
import { buttonVariants } from "@/components/ui/button";
import PageHeader from "@/components/admin/PageHeader";
import SessionLauncher from "@/components/admin/editor/SessionLauncher";
import LocalDate from "@/components/LocalDate";

export const metadata: Metadata = { title: "Games" };

type GameRow = {
  id: string;
  title: string;
  wrong_answer_penalty: boolean;
  final_jeopardy_enabled: boolean;
  teams: { id: string }[];
  rounds: { id: string; order: number; categories: { questions: { count: number }[] }[] }[];
  game_sessions: Pick<GameSession, "id" | "status" | "started_at">[];
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const PRIMARY = "basis-full lg:basis-auto";
const SECONDARY = "grow basis-0 lg:grow-0 lg:basis-auto";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("games")
    .select(
      "id, title, wrong_answer_penalty, final_jeopardy_enabled, teams(id), rounds(id, order, categories(questions(count))), game_sessions(id, status, started_at)",
    )
    .eq("admin_id", user!.id)
    .order("created_at", { ascending: false })
    .overrideTypes<GameRow[], { merge: false }>();
  const games = data ?? [];
  const played = games.reduce((n, g) => n + g.game_sessions.filter((s) => s.status === "completed").length, 0);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <PageHeader
        title="Games"
        meta={games.length > 0 ? `${plural(games.length, "game")} · ${plural(played, "session")} played` : undefined}
        actions={
          games.length > 0 && (
            <Link href="/admin/games/new" className={buttonVariants()}>
              <Plus aria-hidden />
              New game
            </Link>
          )
        }
      />
      {games.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="flex flex-col gap-4">
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </ul>
      )}
    </div>
  );
}

function GameCard({ game }: { game: GameRow }) {
  const sessions = game.game_sessions.toSorted((a, b) => b.started_at.localeCompare(a.started_at));
  const live = sessions.find((s) => s.status !== "completed");
  const finished = sessions.filter((s) => s.status === "completed");
  const rounds = game.rounds.toSorted((a, b) => a.order - b.order);
  const clues = rounds.reduce(
    (n, r) => n + r.categories.reduce((m, c) => m + (c.questions[0]?.count ?? 0), 0),
    0,
  );
  const runUrl = live && `/admin/games/${game.id}/run/${live.id}`;

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-line bg-card p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="truncate text-lg font-bold text-fg">{game.title}</h2>
          {runUrl && (
            <Link
              href={runUrl}
              className="inline-flex h-6 shrink-0 items-center rounded-full bg-gold px-2.5 text-xs font-bold text-on-gold transition-colors duration-150 ease-out hover:bg-gold-hover"
            >
              Live
            </Link>
          )}
          {finished.length > 0 && (
            <Chip>{finished.length === 1 ? "Played once" : `Played ${finished.length} times`}</Chip>
          )}
          {!live && finished.length === 0 && <Chip>Draft</Chip>}
        </div>
        <p className="text-sm text-fg-3 tabular-nums">
          {plural(rounds.length, "round")} · {plural(clues, "clue")} · {plural(game.teams.length, "team")}
          {sessions[0] && (
            <>
              {" · "}Last played <LocalDate iso={sessions[0].started_at} />
            </>
          )}
        </p>
        {(game.wrong_answer_penalty || game.final_jeopardy_enabled) && (
          <ul className="flex flex-wrap gap-2" aria-label="Rules">
            {game.wrong_answer_penalty && (
              <Setting icon={<CircleMinus aria-hidden className="size-3.5" />}>Wrong answers cost points</Setting>
            )}
            {game.final_jeopardy_enabled && (
              <Setting icon={<Flag aria-hidden className="size-3.5" />}>Final Jeopardy</Setting>
            )}
          </ul>
        )}
      </div>
      {/* On phones the main action takes the first row and the others share the second; a game that
          cannot launch yet leads with Edit instead. */}
      <div className="flex flex-wrap items-start gap-3 lg:shrink-0 lg:flex-nowrap">
        <Link href={`/admin/games/${game.id}`} className={buttonVariants({ variant: "secondary", className: SECONDARY })}>
          <Pencil aria-hidden />
          Edit
        </Link>
        {finished[0] && (
          <Link
            href={`/admin/games/${game.id}/sessions/${finished[0].id}`}
            className={buttonVariants({ variant: "secondary", className: SECONDARY })}
          >
            <ChartColumn aria-hidden />
            Results
          </Link>
        )}
        {runUrl ? (
          <Link href={runUrl} className={buttonVariants({ className: `${PRIMARY} max-lg:order-first` })}>
            <Play aria-hidden />
            Resume
          </Link>
        ) : (
          <SessionLauncher
            game={{ id: game.id, teams: game.teams, rounds }}
            className={launchBlocker({ teams: game.teams, rounds }) ? PRIMARY : `${PRIMARY} max-lg:order-first`}
          />
        )}
      </div>
    </li>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center rounded-full border border-line bg-ink-800 px-2.5 text-xs font-semibold text-fg-2">
      {children}
    </span>
  );
}

function Setting({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="inline-flex h-6 items-center gap-1.5 rounded-sm bg-ink-800 px-2 text-xs font-medium text-fg-2">
      {icon}
      {children}
    </li>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-12 text-center sm:px-8 sm:py-16">
      <h2 className="text-xl font-bold text-fg">No games yet</h2>
      <p className="max-w-md text-base text-fg-2">
        Create a game, then add its clues by hand or import them from a JSON file.
      </p>
      <div className="mt-4 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link href="/admin/games/new" className={buttonVariants()}>
          <Plus aria-hidden />
          New game
        </Link>
        <a href="/jeopardy-template.json" download className={buttonVariants({ variant: "secondary" })}>
          <Download aria-hidden />
          Download template
        </a>
      </div>
    </div>
  );
}
