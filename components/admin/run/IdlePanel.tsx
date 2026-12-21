import { useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { GameWithRounds } from "@/lib/types";
import { formatDollars } from "@/lib/game-utils";
import { Button } from "@/components/ui/button";
import { ActionBar, BarNote } from "./parts";

export default function IdlePanel({
  game, round, roundIdx, revealed, scores,
  onSelectQuestion, onChangeRound, onStartFinal, onEndGame,
}: {
  game: GameWithRounds;
  round: GameWithRounds["rounds"][number] | undefined;
  roundIdx: number;
  revealed: string[];
  scores: ReactNode;
  onSelectQuestion: (id: string) => void;
  onChangeRound: (index: number) => void;
  onStartFinal?: () => void;
  onEndGame: () => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const categories = round?.categories ?? [];
  const rows = Math.max(0, ...categories.map((c) => c.questions.length));
  const left = categories.reduce((n, c) => n + c.questions.filter((q) => !revealed.includes(q.id)).length, 0);
  const last = roundIdx >= game.rounds.length - 1;

  return (
    <>
      <div className="flex flex-col gap-4 p-4">
        {scores}
        <div className="flex flex-col gap-1">
          <h2 tabIndex={-1} className="text-xl font-bold text-fg">
            {round?.name ?? "No rounds"}
          </h2>
          <p aria-live="polite" className="text-sm text-fg-3">
            {notice ?? (left > 0 ? "Tap a clue to show it on the TV." : "Every clue in this round is played.")}
          </p>
        </div>

        {/* One column per category, as on the TV. Each column fills top to bottom, so a short column leaves its
            gap at the foot instead of shifting the rows beside it. */}
        <div className="-mx-4 overflow-x-auto px-4">
          <div
            className="grid grid-flow-col gap-1"
            style={{
              gridTemplateColumns: `repeat(${categories.length}, minmax(56px, 1fr))`,
              gridTemplateRows: `auto repeat(${rows}, 48px)`,
            }}
          >
            {categories.map((cat) => [
              <p
                key={cat.id}
                className="line-clamp-2 self-end pb-1 text-center text-xs leading-4 font-semibold text-balance break-words text-fg-2"
              >
                {cat.name}
              </p>,
              ...cat.questions.map((q) => {
                const played = revealed.includes(q.id);
                const name = `${cat.name} ${formatDollars(q.points)}`;
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-disabled={played || undefined}
                    aria-label={played ? `${name}, played` : q.is_double ? `${name}, double points` : name}
                    onClick={() => {
                      if (played) return setNotice(`${name} is already played.`);
                      setNotice(null);
                      onSelectQuestion(q.id);
                    }}
                    className={`relative flex items-center justify-center rounded-md transition-[transform,background-color] duration-150 ease-out ${
                      played
                        ? "bg-ink-950 text-fg-3"
                        : "bg-ink-700 font-russo text-[15px] text-gold tabular-nums hover:bg-ink-600 motion-safe:active:scale-[0.97]"
                    }`}
                  >
                    {played ? <Check aria-hidden className="size-4" /> : formatDollars(q.points)}
                    {q.is_double && !played && (
                      <Star aria-hidden className="absolute top-1 right-1 size-2.5 fill-current" />
                    )}
                  </button>
                );
              }),
              ...Array.from({ length: rows - cat.questions.length }, (_, i) => <span key={`${cat.id}-${i}`} />),
            ])}
          </div>
        </div>
      </div>

      <ActionBar>
        {last && !onStartFinal && game.final_jeopardy_enabled && (
          <BarNote>Final Jeopardy has no clue yet, so the game ends after this round.</BarNote>
        )}
        <div className="flex gap-2">
          {roundIdx > 0 && (
            <Button variant="secondary" size="touch" className="flex-1" onClick={() => onChangeRound(roundIdx - 1)}>
              <ChevronLeft aria-hidden />
              Previous round
            </Button>
          )}
          {!last ? (
            <Button
              variant={left === 0 ? "primary" : "secondary"}
              size="touch"
              className="flex-1"
              onClick={() => onChangeRound(roundIdx + 1)}
            >
              Next round
              <ChevronRight aria-hidden />
            </Button>
          ) : onStartFinal ? (
            <Button size="touch" className="flex-1" onClick={onStartFinal}>
              Start final round
            </Button>
          ) : (
            <Button size="touch" className="flex-1" onClick={onEndGame}>
              Show final scores
            </Button>
          )}
        </div>
      </ActionBar>
    </>
  );
}
