"use client";

import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import type { SessionTeamWithTeam } from "@/lib/types";
import { formatDollars, ordinal, ranks } from "@/lib/game-utils";
import { easeInOut, easeOut } from "@/lib/motion";
import { GoldRule, Rise, Swatch, useIdleCursor } from "@/components/board/tv";

// Block heights by rank, in units: 38%, 28% and 20% of a 16:9 stage, which is 56.25u tall.
const BLOCK = ["", "h-[calc(var(--u)*21.4)]", "h-[calc(var(--u)*15.75)]", "h-[calc(var(--u)*11.25)]"];
const STEP = 0.6;
const RISE = 0.5;

/** The end of the game: a podium that rises third to first, then the winner and one pass of confetti. */
export default function FinalLeaderboard({ title, sessionTeams }: { title: string; sessionTeams: SessionTeamWithTeam[] }) {
  const reduced = useReducedMotion();
  const idle = useIdleCursor();
  const rank = ranks(sessionTeams.map((st) => st.score));
  const podium = sessionTeams.slice(0, 3).map((team, i) => ({ team, rank: rank[i], center: i === 0 }));
  const rest = sessionTeams.slice(3).map((team, i) => ({ team, rank: rank[i + 3] }));
  const tiedFirst = rank.filter((r) => r === 1).length > 1;

  // Lower ranks rise first and tied ranks rise together; with reduced motion everything fades in at once.
  const lastRank = Math.max(...podium.map((p) => p.rank));
  const riseAt = (r: number) => (reduced ? 0.3 : 0.3 + (lastRank - r) * STEP);
  const winnerAt = riseAt(1) + (reduced ? 0 : RISE + 0.3);
  // 2nd, 1st, 3rd from left to right.
  const order = podium.length > 1 ? [podium[1], podium[0], ...podium.slice(2)] : podium;

  return (
    <MotionConfig reducedMotion="user">
      <main
        className={`tv fixed inset-0 flex flex-col items-center gap-8 overflow-hidden bg-ink-950 p-8 ${idle ? "cursor-none" : ""}`}
      >
        <header className="flex flex-col items-center gap-3 text-center">
          <GoldRule />
          <Rise className="font-russo text-u-3 leading-none tracking-[0.04em] text-fg uppercase">
            <h1>Final scores</h1>
          </Rise>
          <p className="text-u-1.5 font-semibold text-fg-2">{title}</p>
        </header>

        <ol aria-label="Podium" className="flex min-h-0 flex-1 items-end justify-center gap-4">
          {order.map(({ team, rank, center }) => {
            const winner = rank === 1;
            const at = winner ? winnerAt : riseAt(rank);
            return (
              <li
                key={team.id}
                className={`flex flex-col items-center gap-3 text-center ${
                  center ? "w-[calc(var(--u)*28)]" : "w-[calc(var(--u)*21)]"
                }`}
              >
                {/* A name may run past its block's edges before it wraps; the podium's steps keep it clear of the
                    names beside it. */}
                <motion.div
                  className={`flex w-max flex-col items-center gap-2 ${
                    winner ? "max-w-[calc(var(--u)*34)]" : "max-w-[calc(var(--u)*24)]"
                  }`}
                  initial={{ opacity: 0, y: winner ? 24 : 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: at, duration: 0.32, ease: easeOut }}
                >
                  {winner && tiedFirst && <p className="text-u-1.5 font-semibold text-fg-2">Tied for 1st</p>}
                  <p className="flex items-center gap-3">
                    <Swatch
                      color={team.team.color}
                      className={winner ? "size-[calc(var(--u)*2.4)]" : "size-[calc(var(--u)*1.6)]"}
                    />
                    <span
                      className={`leading-tight font-bold text-balance break-words text-fg ${winner ? "text-u-4" : "text-u-[2.4]"}`}
                    >
                      {team.team.name}
                    </span>
                  </p>
                  <p
                    className={`font-russo leading-none tabular-nums ${winner ? "text-u-[5.5]" : "text-u-[3.2]"} ${
                      team.score < 0 ? "text-incorrect" : "text-gold"
                    }`}
                  >
                    {formatDollars(team.score)}
                  </p>
                </motion.div>
                {/* clip-path is both the rise and the cut corner, so the two sit on separate elements. */}
                <motion.div
                  className="w-full"
                  initial={reduced ? { opacity: 0 } : { clipPath: "inset(100% 0 0 0)" }}
                  animate={reduced ? { opacity: 1 } : { clipPath: "inset(0% 0 0 0)" }}
                  transition={{ delay: riseAt(rank), duration: reduced ? 0.3 : RISE, ease: easeInOut }}
                >
                  <div className={`corner-cut flex w-full justify-center rounded-t-lg bg-ink-700 pt-4 ${BLOCK[rank]}`}>
                    <span
                      aria-label={`${ordinal(rank)} place`}
                      className={`font-russo text-u-4 leading-none ${winner ? "text-gold" : "text-fg"}`}
                    >
                      {rank}
                    </span>
                  </div>
                </motion.div>
              </li>
            );
          })}
        </ol>

        {rest.length > 0 && (
          <motion.ol
            aria-label="Other teams"
            className="flex max-w-full flex-wrap justify-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.32, ease: easeOut }}
          >
            {rest.map(({ team, rank }) => (
              <li
                key={team.id}
                className="flex items-center gap-3 rounded-md bg-ink-850 px-5 py-2 text-u-1.5 leading-tight"
              >
                <span className="font-semibold text-fg-3">{ordinal(rank)}</span>
                <Swatch color={team.team.color} />
                <span className="font-bold text-fg">{team.team.name}</span>
                <span className="font-russo text-fg tabular-nums">{formatDollars(team.score)}</span>
              </li>
            ))}
          </motion.ol>
        )}

        {!reduced && podium.length > 0 && <Confetti at={winnerAt} color={podium[0].team.team.color} />}
      </main>
    </MotionConfig>
  );
}

// Fixed irrational-step spreads rather than random numbers, so the server render and hydration agree. Position
// and delay follow the plastic-number pair, which scatters points evenly over a square; steps that add up to 1,
// such as 0.618 and 0.382, put every piece on one diagonal line.
const PIECES = Array.from({ length: 80 }, (_, i) => ({
  left: ((0.5 + i * 0.7548777) % 1) * 100,
  delay: ((0.5 + i * 0.5698403) % 1) * 0.4,
  fall: 0.9 + ((i * 0.618034) % 1) * 0.3,
  drift: (((i * 0.4142136) % 1) - 0.5) * 12,
  turn: (((i * 0.3183099) % 1) - 0.5) * 720,
  tint: i % 3,
}));

/** One 1.6-second fall in gold, white and the winner's colour. */
function Confetti({ at, color }: { at: number; color: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {PIECES.map((piece, i) => (
        <motion.span
          key={i}
          className={`absolute top-0 h-[calc(var(--u)*0.9)] w-[calc(var(--u)*0.45)] ${
            piece.tint === 0 ? "bg-gold" : piece.tint === 1 ? "bg-fg" : ""
          }`}
          style={{ left: `${piece.left}%`, backgroundColor: piece.tint === 2 ? color : undefined }}
          initial={{ y: "-5vh", x: "0vw", rotate: 0 }}
          animate={{ y: "105vh", x: `${piece.drift}vw`, rotate: piece.turn }}
          transition={{ delay: at + piece.delay, duration: piece.fall, ease: "linear" }}
        />
      ))}
    </div>
  );
}
