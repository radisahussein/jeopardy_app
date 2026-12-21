"use client";

import { motion } from "framer-motion";
import type { Board } from "@/lib/types";
import { formatDollars } from "@/lib/game-utils";
import { easeInOut, easeOut } from "@/lib/motion";

/**
 * One round's categories and tiles. Mounted once per round, so a new round fades in column by column.
 * Each tile shares its layoutId with the clue stage: the tile grows into the clue and shrinks back into place.
 */
export default function BoardGrid({ round, revealed }: { round: Board["rounds"][number]; revealed: string[] }) {
  const rows = Math.max(1, ...round.categories.map((c) => c.questions.length));
  const fadeIn = (column: number) => ({
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: {
      duration: 0.12,
      delay: column * 0.03,
      ease: easeOut,
      layout: { duration: 0.26, ease: easeInOut },
    },
  });

  return (
    <div
      className="grid h-full gap-2"
      style={{
        gridTemplateColumns: `repeat(${round.categories.length}, minmax(0, 1fr))`,
        gridTemplateRows: `auto repeat(${rows}, minmax(0, 1fr))`,
      }}
    >
      {round.categories.map((category, column) => (
        <motion.div
          key={category.id}
          {...fadeIn(column)}
          className="flex min-h-[calc(var(--u)*5.5)] items-center justify-center rounded-md bg-ink-850 px-3 py-2 text-center"
        >
          <p className="line-clamp-2 font-russo text-u-1.75 leading-[1.05] tracking-[0.02em] text-balance break-words text-fg uppercase">
            {category.name}
          </p>
        </motion.div>
      ))}
      {Array.from({ length: rows }, (_, row) =>
        round.categories.map((category, column) => {
          const question = category.questions[row];
          const live = question && !revealed.includes(question.id);
          return (
            <motion.div
              key={question?.id ?? `${category.id}-${row}`}
              layoutId={question?.id}
              layoutCrossfade={false}
              {...fadeIn(column)}
              className={
                live
                  ? "corner-cut @container flex items-center justify-center rounded-md bg-ink-700"
                  : "rounded-md bg-ink-900"
              }
            >
              {live && (
                // 26% of the tile's width keeps $1,000 inside a narrow tile when a round has many categories.
                <span className="font-russo text-[min(calc(var(--u)*4),26cqi)] leading-none text-gold tabular-nums">
                  {formatDollars(question.points)}
                </span>
              )}
            </motion.div>
          );
        })
      )}
    </div>
  );
}
