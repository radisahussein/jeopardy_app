"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { GameWithRounds, Json } from "@/lib/types";
import { sortGame } from "@/lib/game-utils";
import { ImportData, validateImportData } from "@/lib/game-import";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const MAX_MB = 5;

type State = { kind: "ready"; data: ImportData; failed: boolean } | { kind: "invalid"; message: string };

/** Download template and Import JSON. Whatever goes wrong is said inside the import dialog. */
export default function JsonImport({
  game,
  onImported,
}: {
  game: GameWithRounds;
  /** Gets the game with the imported rounds added after its own. */
  onImported: (game: GameWithRounds) => void;
}) {
  const supabase = createClient();
  // The state outlives open so the dialog keeps its content while it closes.
  const [state, setState] = useState<State | null>(null);
  const [open, setOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  function read(file: File | undefined) {
    if (!file) return;
    const show = (s: State) => {
      setState(s);
      setOpen(true);
    };
    if (file.size > MAX_MB * 1024 * 1024) return show({ kind: "invalid", message: `That file is over ${MAX_MB} MB.` });
    file
      .text()
      .then((text) => show({ kind: "ready", data: validateImportData(JSON.parse(text)), failed: false }))
      .catch((err) =>
        show({
          kind: "invalid",
          message: err instanceof SyntaxError ? "That file isn't valid JSON." : err instanceof Error ? err.message : String(err),
        })
      );
  }

  async function runImport(data: ImportData) {
    setImporting(true);
    // One call, one transaction: a file that fails halfway leaves the game as it was.
    const { error } = await supabase.rpc("import_game", { p_game_id: game.id, p_data: data as unknown as Json });
    const { data: rounds } = error
      ? { data: null }
      : await supabase
          .from("rounds")
          .select("*, categories(*, questions(*))")
          .eq("game_id", game.id)
          .overrideTypes<GameWithRounds["rounds"], { merge: false }>();
    setImporting(false);
    if (!rounds) return setState({ kind: "ready", data, failed: true });
    onImported(sortGame({ ...game, rounds, final_jeopardy_question: data.final_jeopardy ?? game.final_jeopardy_question }));
    setOpen(false);
  }

  return (
    <>
      <a href="/jeopardy-template.json" download="jeopardy-template.json" className={buttonVariants({ variant: "ghost" })}>
        <Download aria-hidden />
        Download template
      </a>
      <Button variant="secondary" onClick={() => fileInput.current?.click()}>
        <Upload aria-hidden />
        Import JSON
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        aria-label="JSON file to import"
        className="hidden"
        onChange={(e) => {
          read(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <Dialog open={open} onOpenChange={(o) => !importing && setOpen(o)}>
        {state && (
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
            {state.kind === "invalid" ? (
              <>
                <DialogHeader>
                  <DialogTitle>This file can&apos;t be imported</DialogTitle>
                  <DialogDescription>{state.message}</DialogDescription>
                </DialogHeader>
                <p className="text-sm text-fg-3">The template shows the layout the file needs. Nothing in your game changed.</p>
                <Footer>
                  <Button variant="secondary" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => fileInput.current?.click()}>Choose another file</Button>
                </Footer>
              </>
            ) : (
              <Summary
                data={state.data}
                failed={state.failed}
                replacesFinal={!!game.final_jeopardy_question}
                importing={importing}
                onCancel={() => setOpen(false)}
                onImport={() => runImport(state.data)}
              />
            )}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

function Summary({
  data, failed, replacesFinal, importing, onCancel, onImport,
}: {
  data: ImportData;
  failed: boolean;
  replacesFinal: boolean;
  importing: boolean;
  onCancel: () => void;
  onImport: () => void;
}) {
  const categories = data.rounds.flatMap((r) => r.categories);
  const clues = categories.flatMap((c) => c.questions);
  const doubles = clues.filter((q) => q.is_double).length;
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Import {plural(data.rounds.length, "round")}?</DialogTitle>
        <DialogDescription>They go after the rounds the game already has.</DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-3 gap-2">
        {[
          [data.rounds.length, "Rounds"],
          [categories.length, "Categories"],
          [clues.length, "Clues"],
        ].map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse items-center gap-1 rounded-md bg-ink-800 p-3">
            <dt className="text-sm text-fg-2">{label}</dt>
            <dd className="font-russo text-2xl text-gold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>
      <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto">
        {data.rounds.map((r, i) => (
          <li key={i} className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2 text-sm">
            <span className="truncate font-semibold text-fg">{r.name}</span>
            <span className="shrink-0 text-fg-3">
              {plural(r.categories.length, "category", "categories")} ·{" "}
              {plural(r.categories.reduce((n, c) => n + c.questions.length, 0), "clue")}
            </span>
          </li>
        ))}
      </ul>
      {(doubles > 0 || data.final_jeopardy) && (
        <ul className="flex flex-col gap-1 text-sm text-fg-2">
          {doubles > 0 && <li>{plural(doubles, "double points clue")}</li>}
          {data.final_jeopardy && (
            <li>
              A final round clue in {data.final_jeopardy.category}
              {replacesFinal ? ", which replaces the one you have" : ""}
            </li>
          )}
        </ul>
      )}
      {failed && (
        <p role="alert" className="text-sm font-semibold text-incorrect">
          Couldn&apos;t import the file. Nothing in your game changed; try again.
        </p>
      )}
      <Footer>
        <Button variant="secondary" onClick={onCancel} disabled={importing}>
          Cancel
        </Button>
        <Button onClick={onImport} aria-busy={importing || undefined} disabled={importing}>
          <Upload aria-hidden />
          {importing ? "Importing…" : "Import"}
        </Button>
      </Footer>
    </>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{children}</div>;
}
