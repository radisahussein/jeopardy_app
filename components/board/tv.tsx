"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { easeInOut, easeOut } from "@/lib/motion";

/** A team's colour, always beside the team's name: colour alone never names a team. */
export function Swatch({ color, className = "size-[calc(var(--u)*1.1)]" }: { color: string; className?: string }) {
  return <span aria-hidden className={`shrink-0 rounded-full ${className}`} style={{ backgroundColor: color }} />;
}

/** The gold line that opens an announcement: it wipes out from the middle, or fades in with reduced motion. */
export function GoldRule() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      className="h-1 w-40 bg-gold"
      initial={reduced ? { opacity: 0 } : { clipPath: "inset(0 50% 0 50%)" }}
      animate={reduced ? { opacity: 1 } : { clipPath: "inset(0 0% 0 0%)" }}
      transition={{ duration: 0.4, ease: easeInOut }}
    />
  );
}

/** Rises into place after the gold rule has drawn. */
export function Rise({ delay = 0.4, className, children }: { delay?: number; className: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.32, ease: easeOut }}
    >
      {children}
    </motion.div>
  );
}

const bands = {
  correct: "bg-correct-fill",
  incorrect: "bg-incorrect-fill",
  none: "bg-ink-950",
};

/** A full-width verdict: the band wipes out from the middle, then its word fades in. */
export function VerdictBand({ tone, size, children }: { tone: keyof typeof bands; size: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    // clip-path is both the wipe and the cut corner, so the two sit on separate elements.
    <motion.div
      initial={reduced ? { opacity: 0 } : { clipPath: "inset(0 50% 0 50%)" }}
      animate={reduced ? { opacity: 1 } : { clipPath: "inset(0 0% 0 0%)" }}
      transition={{ duration: 0.24, ease: easeOut }}
    >
      <div className={`corner-cut flex items-center justify-center rounded-md px-8 py-5 ${bands[tone]}`}>
        <motion.p
          className={`font-russo leading-none tracking-[0.04em] text-fg uppercase ${size}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduced ? 0 : 0.12, duration: 0.2, ease: easeOut }}
        >
          {children}
        </motion.p>
      </div>
    </motion.div>
  );
}

export function AnswerPanel({ answer, size = "text-u-4" }: { answer: string | null; size?: string }) {
  return (
    <div className="mx-auto max-w-full rounded-lg bg-ink-850 px-10 py-4 text-center">
      <p className="text-u-1.5 font-semibold text-fg-2">Answer</p>
      <p className={`leading-tight font-bold text-balance text-fg ${size}`}>{answer || "No answer was saved"}</p>
    </div>
  );
}

/** True once the pointer has been still for 3 seconds, so a TV does not show a parked cursor over the game. */
export function useIdleCursor() {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), 3000);
    function wake() {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), 3000);
    }
    window.addEventListener("pointermove", wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
    };
  }, []);
  return idle;
}
