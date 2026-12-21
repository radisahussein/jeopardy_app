"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import type { Board, BoardState } from "@/lib/types";
import { formatDollars, signedDollars } from "@/lib/game-utils";
import { easeInOut, easeOut } from "@/lib/motion";
import { AnswerPanel, GoldRule, Rise, Swatch, VerdictBand } from "./tv";

type Active = NonNullable<BoardState["active_question"]>;
type Team = Board["teams"][number];

/**
 * The open question, grown out of its tile. Its surface carries the tile's layoutId; the words sit on a sibling
 * layer that fades in once the surface has grown, because a layout animation scales its children.
 */
export default function ClueStage({
  question,
  active,
  category,
  teams,
  quietIncorrect,
}: {
  question: NonNullable<Board["question"]>;
  active: Active;
  category: string;
  teams: Team[];
  /** The wrong answer already on screen when the board loaded, which does not flash again. */
  quietIncorrect: string | null | undefined;
}) {
  const reduced = useReducedMotion();
  const teamOf = (id: string | null | undefined) => teams.find((st) => st.team_id === id);
  const picker = teamOf(active.picking_team_id);

  // The locked bet shows for a second between the announcement and the clue.
  const [phase, setPhase] = useState(active.phase);
  const [betLocked, setBetLocked] = useState(false);
  if (active.phase !== phase) {
    setPhase(active.phase);
    if (phase === "wagering" && active.phase === "judging") setBetLocked(true);
  }
  useEffect(() => {
    if (!betLocked) return;
    const timer = setTimeout(() => setBetLocked(false), 1000);
    return () => clearTimeout(timer);
  }, [betLocked]);

  const announcing = active.phase === "wagering" || betLocked;
  const view = announcing ? "double" : active.phase === "resolved" || active.phase === "skipped" ? active.phase : "clue";
  const wrong = (active.attempts ?? []).filter((a) => !a.correct).map((a) => teamOf(a.team_id)).filter((t) => t !== undefined);
  const incorrect = active.last_incorrect_event !== quietIncorrect ? active.last_incorrect_event : null;

  return (
    <div className="absolute inset-0 z-10">
      <motion.div
        layoutId={question.id}
        layoutCrossfade={false}
        className={`corner-cut absolute inset-0 rounded-xl transition-colors duration-300 ${
          announcing ? "bg-ink-950" : "bg-ink-700"
        }`}
        initial={reduced ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, layout: { duration: 0.42, ease: easeInOut } }}
      />
      <motion.div
        className="absolute inset-0 flex flex-col gap-4 p-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: reduced ? 0 : 0.3, duration: 0.2, ease: easeOut } }}
        exit={{ opacity: 0, transition: { duration: reduced ? 0.2 : 0.1 } }}
      >
        <header className="flex items-baseline justify-center gap-6 font-russo text-u-1.75 leading-none tracking-[0.02em] uppercase">
          <span className="text-fg">{category}</span>
          <span className="text-gold tabular-nums">
            {active.wager_amount && !announcing ? `Bet ${formatDollars(active.wager_amount)}` : formatDollars(question.points)}
          </span>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            className="flex min-h-0 flex-1 flex-col justify-center gap-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: easeOut }}
          >
            {view === "double" && (
              <DoubleAnnouncement
                bet={betLocked ? (active.wager_amount ?? null) : null}
                picker={picker}
                maxWager={question.max_wager ?? (picker ? Math.max(picker.score, 5) : null)}
              />
            )}
            {view === "clue" && <Clue text={question.text} image={question.image_url} />}
            {view === "resolved" && (
              <>
                <VerdictBand tone={active.resolved_correct ? "correct" : "incorrect"} size="text-u-7">
                  {active.resolved_correct ? "Correct" : "Wrong"}
                </VerdictBand>
                <AnsweredBy team={teamOf(active.answering_team_id)} delta={active.score_delta_event?.delta ?? 0} />
                <AnswerPanel answer={question.answer} />
              </>
            )}
            {view === "skipped" && (
              <>
                <VerdictBand tone="none" size="text-u-7">
                  No one got it
                </VerdictBand>
                <AnswerPanel answer={question.answer} />
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {view === "clue" && (picker || wrong.length > 0) && (
          <footer className="flex items-end justify-between gap-8">
            {picker ? (
              <p className="flex items-center gap-3 text-u-1.5 font-semibold text-fg-2">
                <Swatch color={picker.team.color} />
                <span>
                  Picked by <span className="text-fg">{picker.team.name}</span>
                </span>
              </p>
            ) : (
              <span />
            )}
            <ul aria-label="Wrong answers" className="flex flex-wrap justify-end gap-2">
              {wrong.map((st) => (
                <li
                  key={st.team_id}
                  className="flex items-center gap-2 rounded-full bg-ink-850 py-1.5 pr-5 pl-4 text-u-1.5 font-semibold text-fg"
                >
                  <X aria-label="Wrong" className="size-[calc(var(--u)*1.5)] text-incorrect" strokeWidth={3} />
                  {st.team.name}
                </li>
              ))}
            </ul>
          </footer>
        )}
      </motion.div>

      {incorrect && <WrongFlash key={incorrect} />}
    </div>
  );
}

function Clue({ text, image }: { text: string | null; image: string | null }) {
  const small = Boolean(image) || (text?.length ?? 0) > 120;
  const words = (
    <p
      className={`max-w-[32ch] leading-[1.2] font-semibold text-balance text-fg ${image ? "" : "mx-auto text-center"} ${
        small ? "text-u-[2.8]" : "text-u-[3.6]"
      }`}
    >
      {text}
    </p>
  );
  if (!image) return words;
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center gap-12">
      {/* eslint-disable-next-line @next/next/no-img-element -- host-uploaded images of any size and host */}
      <img src={image} alt="Picture for this clue" className="max-h-[75%] max-w-[45%] min-w-0 rounded-lg object-contain" />
      {words}
    </div>
  );
}

function DoubleAnnouncement({ bet, picker, maxWager }: { bet: number | null; picker?: Team; maxWager: number | null }) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <GoldRule />
      <Rise className="font-russo text-u-6 leading-none tracking-[0.04em] text-gold uppercase">Double points</Rise>
      {bet !== null ? (
        <p className="font-russo text-u-3 leading-none text-gold tabular-nums uppercase">Bet: {formatDollars(bet)}</p>
      ) : (
        <Rise delay={0.5} className="text-u-[2.4] leading-tight font-semibold text-fg">
          {picker ? picker.team.name : "The team that picked it"} is placing a bet
          {maxWager !== null && <span className="text-gold tabular-nums"> up to {formatDollars(maxWager)}</span>}
        </Rise>
      )}
    </div>
  );
}

function AnsweredBy({ team, delta }: { team?: Team; delta: number }) {
  if (!team) return null;
  return (
    <p className="flex items-center justify-center gap-4">
      <Swatch color={team.team.color} className="size-[calc(var(--u)*2.2)]" />
      <span className="text-u-3 leading-tight font-bold text-fg">{team.team.name}</span>
      {delta !== 0 && (
        <span className={`font-russo text-u-3 leading-none tabular-nums ${delta > 0 ? "text-gold" : "text-incorrect"}`}>
          {signedDollars(delta)}
        </span>
      )}
    </p>
  );
}

/** A wrong answer: the stage tints and a WRONG band holds for 1.8 seconds, then the clue returns. */
function WrongFlash() {
  return (
    <motion.div
      aria-hidden
      className="corner-cut pointer-events-none absolute inset-0 flex flex-col justify-center rounded-xl bg-incorrect-tint px-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      // One easing per step: a single curve would stretch over all 1.8 seconds and cut the hold short.
      transition={{ duration: 1.8, times: [0, 0.067, 0.667, 1], ease: [easeOut, "linear", easeOut] }}
    >
      <VerdictBand tone="incorrect" size="text-u-5">
        Wrong
      </VerdictBand>
    </motion.div>
  );
}
