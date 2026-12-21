"use client";

import { useCallback, useRef, useState } from "react";
import { Check } from "lucide-react";

type Work = () => Promise<boolean>;
/** Runs one editor write and reports it in the header. The work returns whether it saved. */
export type Save = (work: Work) => Promise<boolean>;

type Status = "idle" | "saving" | "saved" | "failed";

/**
 * The editor's single save line. A failed write keeps the screen as the host left it and offers Retry, which
 * runs the same write again; other writes may still succeed meanwhile without hiding the failure.
 */
export function useSaveStatus() {
  const [status, setStatus] = useState<Status>("idle");
  const pending = useRef(0);
  const failed = useRef<Work | null>(null);

  const save: Save = useCallback(async (work) => {
    pending.current++;
    setStatus("saving");
    let ok = false;
    try {
      ok = await work();
    } catch {
      ok = false;
    }
    pending.current--;
    if (!ok) failed.current = work;
    else if (failed.current === work) failed.current = null;
    setStatus(failed.current ? "failed" : pending.current ? "saving" : "saved");
    return ok;
  }, []);

  const retry = () => {
    if (failed.current) void save(failed.current);
  };

  const line = (
    <p aria-live="polite" className="flex min-h-8 shrink-0 items-center gap-1.5 text-sm text-fg-3">
      {status === "saving" && "Saving…"}
      {status === "saved" && (
        <>
          <Check aria-hidden className="size-4" />
          Saved
        </>
      )}
      {status === "failed" && (
        <>
          <span className="font-semibold text-incorrect">Couldn&apos;t save.</span>
          <button
            type="button"
            onClick={retry}
            className="h-8 rounded-sm px-1 font-semibold text-fg underline underline-offset-4 hover:text-gold"
          >
            Retry
          </button>
        </>
      )}
    </p>
  );

  return { save, line };
}
