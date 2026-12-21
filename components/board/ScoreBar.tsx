"use client";

import { useEffect, useState, type RefCallback, type RefObject } from "react";
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import type { SessionTeamWithTeam } from "@/lib/types";
import { formatDollars, ordinal, ranks, signedDollars } from "@/lib/game-utils";
import { easeInOut, easeOut } from "@/lib/motion";
import { Swatch } from "./tv";

/** Teams from highest to lowest score. cards collects each card's element so a score change can fly to it. */
export default function ScoreBar({
  teams,
  cards,
}: {
  teams: SessionTeamWithTeam[];
  cards: RefObject<Map<string, HTMLElement>>;
}) {
  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const rank = ranks(sorted.map((st) => st.score));
  // A tie for the top score has no leader.
  const leader = sorted.length > 1 && rank[1] !== 1 ? sorted[0].team_id : null;

  return (
    <ol aria-label="Scores" className="flex h-24 shrink-0 justify-center gap-4">
      {sorted.map((st, i) => (
        <ScoreCard
          key={st.id}
          team={st}
          rank={rank[i]}
          leader={st.team_id === leader}
          cardRef={(el) => {
            if (!el) return;
            cards.current.set(st.team_id, el);
            return () => {
              cards.current.delete(st.team_id);
            };
          }}
        />
      ))}
    </ol>
  );
}

function ScoreCard({
  team,
  rank,
  leader,
  cardRef,
}: {
  team: SessionTeamWithTeam;
  rank: number;
  leader: boolean;
  cardRef: RefCallback<HTMLLIElement>;
}) {
  const [shown, setShown] = useState(team.score);
  const [change, setChange] = useState<{ delta: number; id: number } | null>(null);

  // Compared during render, as React advises over an effect, so the tint paints with the new score.
  if (team.score !== shown) {
    setShown(team.score);
    setChange({ delta: team.score - shown, id: (change?.id ?? 0) + 1 });
  }

  useEffect(() => {
    if (!change) return;
    const timer = setTimeout(() => setChange(null), 1200);
    return () => clearTimeout(timer);
  }, [change]);

  return (
    <motion.li
      ref={cardRef}
      layout="position"
      transition={{ layout: { duration: 0.32, ease: easeInOut } }}
      className={`max-w-[calc(var(--u)*20)] min-w-0 flex-1 ${change ? "z-10" : ""} ${leader ? "corner-cut bg-gold p-0.5" : ""}`}
    >
      <div className="corner-cut relative flex h-full flex-col justify-center gap-1 overflow-hidden rounded-md bg-ink-850 px-5">
        {change && (
          <motion.div
            key={change.id}
            aria-hidden
            className={`absolute inset-0 ${change.delta > 0 ? "bg-correct-tint" : "bg-incorrect-tint"}`}
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: easeOut }}
          />
        )}
        <div className="relative flex items-center gap-2">
          <Swatch color={team.team.color} />
          <span className="truncate text-u-1.5 leading-tight font-bold text-fg">{team.team.name}</span>
          {change ? (
            <span
              className={`ml-auto shrink-0 text-u-1.5 leading-tight font-bold tabular-nums ${
                change.delta > 0 ? "text-correct" : "text-incorrect"
              }`}
            >
              {signedDollars(change.delta)}
            </span>
          ) : (
            <span className="ml-auto flex shrink-0 items-center gap-1.5 text-u-1.25 font-semibold text-fg-3">
              {leader && <Trophy aria-label="Leader" className="size-[calc(var(--u)*1.4)] text-gold" />}
              <span className="sr-only">Rank</span>
              {ordinal(rank)}
            </span>
          )}
        </div>
        {/* The leader's larger score grows downward (the negative margin is the 0.6u size difference), so the
            names on every card stay on one line. */}
        <p
          className={`relative font-russo leading-none tabular-nums ${leader ? "-mb-[calc(var(--u)*0.6)] text-u-3" : "text-u-[2.4]"} ${
            team.score < 0 ? "text-incorrect" : "text-gold"
          }`}
        >
          {formatDollars(team.score)}
        </p>
      </div>
    </motion.li>
  );
}
