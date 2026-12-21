import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, CircleHelp, CircleX } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDollars } from "@/lib/game-utils";
import { BoardState, Team } from "@/lib/types";
import PageHeader from "@/components/admin/PageHeader";
import LocalDate from "@/components/LocalDate";

export const metadata: Metadata = { title: "Results" };

type Attempt = {
  id: string;
  question_id: string;
  answering_team_id: string;
  is_correct: boolean;
  points_delta: number;
  wager_amount: number | null;
  question: { points: number; text: string; is_double: boolean } | null;
};
type SessionRow = { id: string; status: string; started_at: string; ended_at: string | null; board_state: BoardState };

/** +$400, −$200 and $0, with a true minus sign so the column lines up. */
function signed(amount: number) {
  if (amount > 0) return `+${formatDollars(amount)}`;
  if (amount < 0) return `−${formatDollars(-amount)}`;
  return formatDollars(0);
}

function minutesBetween(start: string, end: string) {
  return Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000));
}

export default async function SessionResultsPage({
  params,
}: {
  params: Promise<{ gameId: string; sessionId: string }>;
}) {
  const { gameId, sessionId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: game } = await supabase
    .from("games")
    .select("id, title, teams(*), game_sessions(id, status, started_at, ended_at, board_state)")
    .eq("id", gameId)
    .eq("admin_id", user!.id)
    .single()
    .overrideTypes<{ id: string; title: string; teams: Team[]; game_sessions: SessionRow[] }, { merge: false }>();
  const session = game?.game_sessions.find((s) => s.id === sessionId);
  if (!game || !session) notFound();

  const [{ data: sessionTeams }, { data: attempts }, { data: finals }] = await Promise.all([
    supabase.from("session_teams").select("team_id, score").eq("session_id", sessionId),
    supabase
      .from("question_attempts")
      .select("id, question_id, answering_team_id, is_correct, points_delta, wager_amount, question:questions(points, text, is_double)")
      .eq("session_id", sessionId)
      .order("attempted_at", { ascending: true })
      .overrideTypes<Attempt[], { merge: false }>(),
    supabase.from("final_jeopardy_submissions").select("team_id, wager_amount, is_correct").eq("session_id", sessionId),
  ]);

  const log = attempts ?? [];
  const teamsById = new Map(game.teams.map((t) => [t.id, t]));
  const standings = (sessionTeams ?? [])
    .map((st) => {
      const own = log.filter((a) => a.answering_team_id === st.team_id);
      return {
        team: teamsById.get(st.team_id),
        score: st.score,
        correct: own.filter((a) => a.is_correct).length,
        wrong: own.filter((a) => !a.is_correct).length,
        final: finals?.find((f) => f.team_id === st.team_id),
      };
    })
    .toSorted((a, b) => b.score - a.score);
  const rankOf = (score: number) => 1 + standings.filter((s) => s.score > score).length;
  const leaders = standings.filter((s) => s.score === standings[0]?.score);
  const hasFinal = (finals ?? []).length > 0;

  // A clue skipped with no answer is revealed without an attempt, so count both.
  const cluesPlayed = new Set([...(session.board_state?.revealed_questions ?? []), ...log.map((a) => a.question_id)]).size;
  const correct = log.filter((a) => a.is_correct).length;

  const pastGames = game.game_sessions
    .filter((s) => s.status === "completed")
    .toSorted((a, b) => b.started_at.localeCompare(a.started_at));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <PageHeader
        back={[
          { href: "/admin/dashboard", label: "Games" },
          { href: `/admin/games/${gameId}`, label: "Editor" },
        ]}
        title={`${game.title} results`}
        meta={
          session.ended_at ? (
            <>
              Played <LocalDate iso={session.started_at} /> · {minutesBetween(session.started_at, session.ended_at)} minutes
            </>
          ) : (
            <>
              Started <LocalDate iso={session.started_at} /> · Still being played
            </>
          )
        }
      />

      <section aria-labelledby="summary" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <h2 id="summary" className="sr-only">
          Summary
        </h2>
        {leaders.length > 0 && (
          <div className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4 sm:p-5">
            <p className="text-sm font-semibold text-fg-2">{leaders.length > 1 ? "Tied for first" : "Winner"}</p>
            {leaders.map((s) => (
              <div key={s.team?.id} className="flex min-w-0 items-center gap-3">
                <span aria-hidden className="size-4 shrink-0 rounded-full" style={{ backgroundColor: s.team?.color }} />
                <span className="truncate text-xl font-bold text-fg">{s.team?.name}</span>
              </div>
            ))}
            <p className="font-russo text-4xl text-gold tabular-nums">{formatDollars(leaders[0].score)}</p>
          </div>
        )}
        <dl className="grid grid-cols-2 gap-4 rounded-lg border border-line bg-card p-4 sm:grid-cols-4 sm:p-5">
          <Stat label="Clues played" value={cluesPlayed} />
          <Stat label="Answers judged" value={log.length} />
          <Stat label="Correct" value={correct} icon={<CircleCheck aria-hidden className="size-5 text-correct" />} />
          <Stat label="Wrong" value={log.length - correct} icon={<CircleX aria-hidden className="size-5 text-incorrect" />} />
        </dl>
      </section>

      <section aria-labelledby="teams" className="flex flex-col gap-4">
        <h2 id="teams" className="text-xl font-bold text-fg">
          Teams
        </h2>
        <div className="overflow-x-auto rounded-lg border border-line bg-card">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-left text-fg-2">
              <tr className="border-b border-line">
                <Th>Rank</Th>
                <Th>Team</Th>
                <Th right>Score</Th>
                <Th right>Correct</Th>
                <Th right>Wrong</Th>
                {hasFinal && <Th right>Final bet</Th>}
                {hasFinal && <Th>Final result</Th>}
              </tr>
            </thead>
            <tbody className="text-fg-2">
              {standings.map((s) => (
                <tr key={s.team?.id} className="border-b border-line last:border-0">
                  <Td>{rankOf(s.score)}</Td>
                  <Td>
                    <TeamName team={s.team} />
                  </Td>
                  <Td right className="font-semibold text-fg">{formatDollars(s.score)}</Td>
                  <Td right>{s.correct}</Td>
                  <Td right>{s.wrong}</Td>
                  {hasFinal && <Td right>{s.final ? formatDollars(s.final.wager_amount) : "None"}</Td>}
                  {hasFinal && (
                    <Td>
                      <Verdict correct={s.final ? s.final.is_correct : undefined} />
                    </Td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {log.length > 0 && (
        <section aria-labelledby="log" className="flex flex-col gap-4">
          <h2 id="log" className="text-xl font-bold text-fg">
            Question log
          </h2>
          {/* No overflow wrapper here: it would stop the header row sticking under the nav. Phones have no
              room for four columns, so there each answer becomes a small grid: team and points, clue, result. */}
          <div className="rounded-lg border border-line bg-card">
            <table className="w-full text-sm max-sm:block">
              <caption className="px-4 pt-4 pb-2 text-left text-sm text-fg-3 max-sm:block sm:px-5">
                Every answer the host judged, in the order it happened.
              </caption>
              <thead className="text-left text-fg-2 max-sm:sr-only">
                <tr>
                  <Th sticky>Team</Th>
                  <Th sticky>Clue</Th>
                  <Th sticky>Result</Th>
                  <Th sticky right>Points</Th>
                </tr>
              </thead>
              <tbody className="text-fg-2 max-sm:block">
                {log.map((a) => (
                  <tr
                    key={a.id}
                    className="border-t border-line align-top max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-1 max-sm:px-4 max-sm:py-3 sm:first:border-0"
                  >
                    <Td className="max-sm:p-0">
                      <TeamName team={teamsById.get(a.answering_team_id)} />
                    </Td>
                    <Td className="text-fg max-sm:col-span-2 max-sm:row-start-2 max-sm:p-0 sm:min-w-48">
                      <span className="mr-2 font-semibold whitespace-nowrap text-fg-2 tabular-nums">
                        {a.question ? formatDollars(a.question.points) : ""}
                        {a.question?.is_double && " · Double"}
                      </span>
                      {a.question?.text ?? "Deleted clue"}
                    </Td>
                    <Td className="max-sm:col-span-2 max-sm:row-start-3 max-sm:p-0">
                      <Verdict correct={a.is_correct} />
                    </Td>
                    <Td right className="font-semibold whitespace-nowrap text-fg tabular-nums max-sm:col-start-2 max-sm:row-start-1 max-sm:p-0">
                      {signed(a.points_delta)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {pastGames.length > 1 && (
        <section aria-labelledby="past" className="flex flex-col gap-4">
          <h2 id="past" className="text-xl font-bold text-fg">
            Past games
          </h2>
          <ul className="flex flex-col rounded-lg border border-line bg-card">
            {pastGames.map((s) => (
              <li key={s.id} className="border-b border-line last:border-0">
                <Link
                  href={`/admin/games/${gameId}/sessions/${s.id}`}
                  aria-current={s.id === sessionId ? "page" : undefined}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-base text-fg-2 transition-colors duration-150 ease-out hover:bg-ink-800 hover:text-fg aria-[current=page]:font-semibold aria-[current=page]:text-fg sm:px-5"
                >
                  <span>
                    Played <LocalDate iso={s.started_at} />
                  </span>
                  <span className="text-sm text-fg-3 tabular-nums">
                    {s.id === sessionId ? "Showing now" : s.ended_at && `${minutesBetween(s.started_at, s.ended_at)} minutes`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm font-semibold text-fg-2">{label}</dt>
      <dd className="flex items-center gap-2 font-russo text-title text-fg tabular-nums">
        {icon}
        {value}
      </dd>
    </div>
  );
}

function TeamName({ team }: { team: Team | undefined }) {
  return (
    <span className="flex items-center gap-2 font-semibold whitespace-nowrap text-fg">
      <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: team?.color }} />
      {team?.name ?? "Removed team"}
    </span>
  );
}

/** A verdict as an icon and a word; undefined means no bet, null means placed but never judged. */
function Verdict({ correct }: { correct: boolean | null | undefined }) {
  if (correct === undefined) return <span className="text-fg-3">No bet</span>;
  if (correct === null)
    return (
      <span className="inline-flex items-center gap-1.5 text-fg-2">
        <CircleHelp aria-hidden className="size-4" />
        Not judged
      </span>
    );
  return correct ? (
    <span className="inline-flex items-center gap-1.5 font-semibold text-correct">
      <CircleCheck aria-hidden className="size-4" />
      Correct
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 font-semibold text-incorrect">
      <CircleX aria-hidden className="size-4" />
      Wrong
    </span>
  );
}

function Th({ children, right, sticky }: { children: React.ReactNode; right?: boolean; sticky?: boolean }) {
  return (
    <th
      scope="col"
      className={`px-4 py-3 font-semibold whitespace-nowrap sm:first:pl-5 sm:last:pr-5 ${right ? "text-right" : ""} ${
        // A collapsed table's borders stay put when a header cell sticks, so the rule under it is a shadow.
        sticky ? "sticky top-14 z-10 bg-card shadow-[inset_0_-1px_0_var(--color-line)]" : ""
      }`}
    >
      {children}
    </th>
  );
}

function Td({ children, right, className = "" }: { children: React.ReactNode; right?: boolean; className?: string }) {
  return (
    <td className={`px-4 py-3 sm:first:pl-5 sm:last:pr-5 ${right ? "text-right" : ""} ${className}`}>{children}</td>
  );
}
