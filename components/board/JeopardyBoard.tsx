"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, useAnimate, useReducedMotion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import type { Board } from "@/lib/types";
import { signedDollars } from "@/lib/game-utils";
import { easeInOut } from "@/lib/motion";
import BoardGrid from "./BoardGrid";
import ClueStage from "./ClueStage";
import FinalStage from "./FinalStage";
import ScoreBar from "./ScoreBar";
import { useIdleCursor } from "./tv";

export default function JeopardyBoard({ initialBoard }: { initialBoard: Board }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const idle = useIdleCursor();
  const [board, setBoard] = useState(initialBoard);
  const [live, setLive] = useState(true);
  const cards = useRef(new Map<string, HTMLElement>());
  const [flight, animate] = useAnimate<HTMLParagraphElement>();

  const { session, teams, question, final } = board;
  const state = session.board_state;
  const screen = state.screen;
  const active = state.active_question;
  const round = board.rounds.find((r) => r.id === session.current_round_id) ?? board.rounds[0];
  const category = board.rounds.flatMap((r) => r.categories).find((c) => c.questions.some((q) => q.id === question?.id));
  const finalScreen = screen === "final_wager" || screen === "final_question" || screen === "final_reveal";
  const clueOpen = question && active && (screen === "question" || screen === "double_wager");
  const covered = Boolean(clueOpen || (finalScreen && final));

  // Whatever happened before the board loaded happened before anyone was watching, so it does not play.
  const [onLoad] = useState(() => initialBoard.session.board_state.active_question);
  const [landed, setLanded] = useState(onLoad?.score_delta_event?.event_id);
  const event = active?.score_delta_event;
  const flying = !reduced && event && event.event_id !== landed ? event : null;
  // The card keeps its old score until the flying amount reaches it.
  const shownTeams = flying
    ? teams.map((st) => (st.team_id === flying.team_id ? { ...st, score: st.score - flying.delta } : st))
    : teams;

  const flightId = flying?.event_id;
  const flightTeam = flying?.team_id;
  useEffect(() => {
    if (!flightId || !flightTeam || !flight.current) return;
    const from = flight.current.getBoundingClientRect();
    const to = cards.current.get(flightTeam)?.getBoundingClientRect() ?? from;
    animate(
      flight.current,
      {
        x: [0, to.left + to.width / 2 - (from.left + from.width / 2)],
        y: [0, to.top + to.height / 2 - (from.top + from.height / 2)],
        scale: [1, 0.7],
        opacity: [1, 1, 0],
      },
      { duration: 0.7, delay: 0.25, ease: easeInOut, opacity: { duration: 0.7, delay: 0.25, times: [0, 0.85, 1], ease: "linear" } }
    ).then(() => setLanded(flightId));
  }, [flightId, flightTeam, animate, flight]);

  useEffect(() => {
    if (screen === "leaderboard") router.push(`/play/${session.id}/final`);
  }, [screen, router, session.id]);

  // Realtime only signals that the session or a score changed; the board then reads board() again, since
  // the changed rows cannot carry the question text the host just opened. Reading again on every
  // (re)subscribe also catches up on whatever changed while the TV was offline.
  useEffect(() => {
    const supabase = createClient();
    const id = initialBoard.session.id;
    let latest = 0;
    let scoreRead: ReturnType<typeof setTimeout> | undefined;

    async function refresh() {
      clearTimeout(scoreRead);
      const call = ++latest;
      const { data } = await supabase.rpc("board", { p_session_id: id });
      // An older read that answers late must not overwrite a newer one.
      if (data && call === latest) setBoard(data);
    }

    const channel = supabase
      .channel(`session-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "game_sessions", filter: `id=eq.${id}` }, refresh)
      // The host writes a score and then the board state that explains it. Waiting briefly lets one read
      // carry both, so a score does not change on its card before its amount flies there.
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "session_teams", filter: `session_id=eq.${id}` },
        () => {
          clearTimeout(scoreRead);
          scoreRead = setTimeout(refresh, 400);
        }
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") refresh();
      });

    return () => {
      clearTimeout(scoreRead);
      supabase.removeChannel(channel);
    };
  }, [initialBoard.session.id]);

  return (
    <MotionConfig reducedMotion="user">
      <main className={`tv fixed inset-0 flex flex-col gap-4 overflow-hidden bg-ink-950 p-8 ${idle ? "cursor-none" : ""}`}>
        <div className="relative flex h-7 shrink-0 items-center justify-center">
          {!finalScreen && <h1 className="text-u-1.5 leading-none font-bold text-fg-2">{round?.name}</h1>}
          {!live && (
            <p role="status" className="absolute right-0 rounded-full bg-ink-850 px-4 py-1.5 text-u-1.25 leading-none font-semibold text-fg-2">
              Reconnecting…
            </p>
          )}
        </div>

        <div className="relative min-h-0 flex-1">
          {/* Hidden once covered, so tile edges do not show around the clue's rounded corners. It returns at
              once on close, because the closing clue shrinks back into its tile. */}
          <motion.div
            className="h-full"
            animate={{ opacity: covered ? 0 : 1 }}
            transition={{ duration: 0, delay: covered ? 0.42 : 0 }}
          >
            {round && <BoardGrid key={round.id} round={round} revealed={state.revealed_questions} />}
          </motion.div>
          <AnimatePresence>
            {clueOpen && (
              <ClueStage
                key={question.id}
                question={question}
                active={active}
                category={category?.name ?? ""}
                teams={teams}
                quietIncorrect={onLoad?.question_id === question.id ? onLoad.last_incorrect_event : null}
              />
            )}
            {finalScreen && final && <FinalStage key="final" screen={screen} final={final} teams={teams} />}
          </AnimatePresence>
          {/* Starts at the foot of the stage, below the verdict word and the team line it would otherwise cover. */}
          {flying && (
            <p
              ref={flight}
              key={flying.event_id}
              aria-hidden
              className={`corner-cut absolute bottom-8 left-1/2 z-20 -translate-x-1/2 rounded-md bg-ink-850 px-5 py-3 font-russo text-u-3 leading-none tabular-nums ${
                flying.delta > 0 ? "text-correct" : "text-incorrect"
              }`}
            >
              {signedDollars(flying.delta)}
            </p>
          )}
        </div>

        <ScoreBar teams={shownTeams} cards={cards} />
      </main>
    </MotionConfig>
  );
}
