"use client";

import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import type { Board, BoardState } from "@/lib/types";
import { formatDollars, signedDollars } from "@/lib/game-utils";
import { easeOut } from "@/lib/motion";
import { AnswerPanel, GoldRule, Rise, Swatch } from "./tv";

type Final = NonNullable<Board["final"]>;
type Team = Board["teams"][number];

/** Final Jeopardy over the board: the category while teams bet, then the clue, then the answer and each verdict. */
export default function FinalStage({
  screen,
  final,
  teams,
}: {
  screen: Extract<BoardState["screen"], `final_${string}`>;
  final: Final;
  teams: Team[];
}) {
  return (
    <motion.div
      className="absolute inset-0 z-10 flex flex-col gap-6 bg-ink-950 py-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.26, ease: easeOut }}
    >
      {screen === "final_wager" ? (
        <div className="m-auto flex flex-col items-center gap-6 text-center">
          <GoldRule />
          <Rise className="font-russo text-u-[4.5] leading-none tracking-[0.04em] text-gold uppercase">
            Final Jeopardy
          </Rise>
          <Rise delay={0.5} className="font-russo text-u-3 leading-tight tracking-[0.02em] text-balance text-fg uppercase">
            {final.category}
          </Rise>
          <p className="text-u-2 font-semibold text-fg-2">Teams are writing their bets</p>
        </div>
      ) : (
        <>
          <header className="flex items-baseline justify-center gap-6 font-russo text-u-1.75 leading-none tracking-[0.02em] uppercase">
            <span className="text-gold">Final Jeopardy</span>
            <span className="text-fg">{final.category}</span>
          </header>
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-6">
            <p
              className={`mx-auto max-w-[32ch] text-center leading-[1.2] font-semibold text-balance ${
                screen === "final_reveal" ? "text-u-[2.4] text-fg-2" : "text-u-[3.6] text-fg"
              }`}
            >
              {final.text}
            </p>
            {screen === "final_reveal" && (
              <>
                <AnswerPanel answer={final.answer} size="text-u-3" />
                {final.results && <Results teams={teams} results={final.results} />}
              </>
            )}
          </div>
        </>
      )}
    </motion.div>
  );
}

function Results({ teams, results }: { teams: Team[]; results: NonNullable<Final["results"]> }) {
  return (
    <ul
      aria-label="Final Jeopardy results"
      className={`mx-auto grid w-full gap-x-8 gap-y-2 ${teams.length > 4 ? "max-w-[calc(var(--u)*96)] grid-cols-2" : "max-w-[calc(var(--u)*64)]"}`}
    >
      {teams.map((st) => {
        const result = results.find((r) => r.team_id === st.team_id);
        const wager = result?.wager;
        const correct = result?.is_correct;
        const judged = typeof wager === "number" && typeof correct === "boolean";
        return (
          <li
            key={st.team_id}
            className="grid grid-cols-[minmax(0,1fr)_calc(var(--u)*9)_calc(var(--u)*10)_calc(var(--u)*8)] items-center gap-4 rounded-lg bg-ink-850 px-6 py-2"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Swatch color={st.team.color} className="size-[calc(var(--u)*1.4)]" />
              <span className="truncate text-u-2 font-bold text-fg">{st.team.name}</span>
            </span>
            {judged ? (
              <motion.span
                className="col-span-3 grid grid-cols-subgrid items-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.32, ease: easeOut }}
              >
                <span className="text-u-1.75 font-semibold text-fg-2 tabular-nums">Bet {formatDollars(wager)}</span>
                <span className={`flex items-center gap-2 text-u-2 font-bold ${correct ? "text-correct" : "text-incorrect"}`}>
                  {correct ? (
                    <Check aria-hidden strokeWidth={3} className="size-[calc(var(--u)*2)]" />
                  ) : (
                    <X aria-hidden strokeWidth={3} className="size-[calc(var(--u)*2)]" />
                  )}
                  {correct ? "Correct" : "Wrong"}
                </span>
                <span className={`text-right font-russo text-u-2 tabular-nums ${correct ? "text-correct" : "text-incorrect"}`}>
                  {signedDollars(correct ? wager : -wager)}
                </span>
              </motion.span>
            ) : (
              <span className="col-span-3 text-u-1.75 font-semibold text-fg-3">{result ? "Waiting for the host" : "No bet"}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
