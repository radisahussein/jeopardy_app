"use client";

import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import type { Team } from "@/lib/types";
import { formatDollars } from "@/lib/game-utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

// Pieces every run panel step shares, sized for one thumb on a phone.

/** A team's colour beside its name; the colour alone never names a team. */
export function Swatch({ color }: { color: string }) {
  return <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: color }} />;
}

/**
 * The step's next action, held at the foot of the screen where the thumb rests. It sits last in a column that
 * fills the screen, so it stays at the bottom however short the step above it is.
 */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 mt-auto border-t border-line bg-ink-950 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-bar">
      <div className="mx-auto flex max-w-xl flex-col gap-2">{children}</div>
    </div>
  );
}

/** One line above the bar's buttons: why they are disabled, or what they will do. */
export function BarNote({ children }: { children: ReactNode }) {
  return (
    <p aria-live="polite" className="text-center text-sm font-semibold text-fg-2">
      {children}
    </p>
  );
}

export function TeamButton({
  team,
  selected,
  note,
  onClick,
}: {
  team: Team;
  selected: boolean;
  note?: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex h-14 min-w-0 items-center gap-2 rounded-md border pr-2 pl-3 text-left transition-[transform,background-color,border-color,box-shadow] duration-[180ms] ease-out motion-safe:active:scale-[0.97] ${
        selected
          ? "border-transparent bg-ink-700 shadow-[inset_0_0_0_2px_var(--color-gold)]"
          : "border-line-strong bg-ink-800 hover:bg-ink-700"
      }`}
    >
      <Swatch color={team.color} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base leading-5 font-bold text-fg">{team.name}</span>
        {note}
      </span>
      {selected && <Check aria-hidden className="size-4 shrink-0 text-gold" strokeWidth={3} />}
    </button>
  );
}

/** The clue as the host reads it. A picture shows as a thumbnail: the room sees it full size on the TV. */
export function ClueCard({
  category,
  points,
  text,
  image,
  double,
}: {
  category: string;
  points: number;
  text: string;
  image: string | null;
  double?: boolean;
}) {
  const [enlarged, setEnlarged] = useState(false);
  return (
    <section className="rounded-lg border border-line bg-ink-850 p-4">
      <h2 tabIndex={-1} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-fg-2">
        {double && <span className="rounded-sm bg-gold px-2 py-0.5 font-bold text-on-gold">Double points</span>}
        <span>
          {category} · <span className="font-russo text-gold tabular-nums">{formatDollars(points)}</span>
        </span>
      </h2>
      <div className="mt-2 flex items-start gap-3">
        <p className="min-w-0 flex-1 text-lg leading-[25px] font-semibold text-fg">{text || "This clue has no words yet."}</p>
        {image && (
          <button
            type="button"
            onClick={() => setEnlarged(true)}
            aria-label="Enlarge the picture"
            className="size-16 shrink-0 overflow-hidden rounded-sm border border-line bg-ink-950 transition-transform duration-150 ease-out motion-safe:active:scale-[0.97]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- host-uploaded images of any size and host */}
            <img src={image} alt="" className="size-full object-cover" />
          </button>
        )}
      </div>
      {image && (
        <Dialog open={enlarged} onOpenChange={setEnlarged}>
          <DialogContent className="sm:max-w-2xl">
            <DialogTitle className="text-base">Picture for this clue</DialogTitle>
            {/* eslint-disable-next-line @next/next/no-img-element -- host-uploaded images of any size and host */}
            <img src={image} alt="Picture for this clue" className="max-h-[70dvh] w-full rounded-md object-contain" />
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

export function AnswerBlock({ answer }: { answer: string }) {
  return (
    <div className="rounded-lg bg-ink-800 px-4 py-3">
      <p className="text-[13px] leading-4 font-semibold text-fg-3">Answer</p>
      <p className="mt-1 text-xl font-bold text-gold">{answer || "No answer written."}</p>
    </div>
  );
}

/** A heading for one part of a step: 14px, sentence case. */
export function StepLabel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="text-sm font-semibold text-fg-2">
      {children}
    </h3>
  );
}
