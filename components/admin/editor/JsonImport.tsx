"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { GameWithRounds, Json } from "@/lib/types";
import { sortGame } from "@/lib/game-utils";
import { ImportData, validateImportData } from "@/lib/game-import";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Star, Upload, FileJson } from "lucide-react";

type Props = {
  game: GameWithRounds;
  onImported: (game: GameWithRounds) => void;
};

export default function JsonImport({ game, onImported }: Props) {
  const supabase = createClient();
  const [jsonConfirmData, setJsonConfirmData] = useState<ImportData | null>(null);
  const [importingJson, setImportingJson] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleJsonFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large. Maximum 5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const raw = JSON.parse(ev.target?.result as string);
        const data = validateImportData(raw);
        setJsonConfirmData(data);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Invalid JSON file");
      }
    };
    reader.readAsText(file);
  }

  async function executeJsonImport(data: ImportData) {
    setImportingJson(true);
    // One call, one transaction: a file that fails halfway leaves the game as it was.
    const { error } = await supabase.rpc("import_game", { p_game_id: game.id, p_data: data as unknown as Json });
    const { data: rounds } = error
      ? { data: null }
      : await supabase.from("rounds").select("*, categories(*, questions(*))").eq("game_id", game.id)
          .overrideTypes<GameWithRounds["rounds"], { merge: false }>();
    setImportingJson(false);
    if (!rounds) { toast.error(error?.message ?? "Import failed"); return; }

    onImported(sortGame({ ...game, rounds, final_jeopardy_question: data.final_jeopardy ?? game.final_jeopardy_question }));
    setJsonConfirmData(null);

    const totalCats = data.rounds.reduce((s, r) => s + r.categories.length, 0);
    const totalQs = data.rounds.reduce((s, r) => s + r.categories.reduce((ss, c) => ss + c.questions.length, 0), 0);
    const fjNote = data.final_jeopardy ? " + Final Jeopardy" : "";
    toast.success(`Imported ${data.rounds.length} round(s), ${totalCats} categories, ${totalQs} questions${fjNote}`);
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleJsonFileInput}
      />
      <a
        href="/jeopardy-template.json"
        download="jeopardy-template.json"
        className="inline-flex items-center gap-1.5 text-white/25 hover:text-white/50 font-chakra text-xs h-9 px-2 transition-colors"
        title="Download JSON template"
      >
        <FileJson className="w-3.5 h-3.5" />
        Template
      </a>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => fileInputRef.current?.click()}
        className="gap-1.5 text-white/40 hover:text-[#FFDB58] hover:bg-[#FFDB58]/5 border border-white/10 hover:border-[#FFDB58]/20 font-chakra text-xs h-9 px-3"
      >
        <Upload className="w-3.5 h-3.5" />
        Import JSON
      </Button>

      {jsonConfirmData && (
        <JsonImportModal
          data={jsonConfirmData}
          importing={importingJson}
          onConfirm={() => executeJsonImport(jsonConfirmData)}
          onClose={() => setJsonConfirmData(null)}
        />
      )}
    </>
  );
}

function JsonImportModal({
  data, importing, onConfirm, onClose,
}: {
  data: ImportData;
  importing: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const totalCats = data.rounds.reduce((s, r) => s + r.categories.length, 0);
  const totalQs = data.rounds.reduce((s, r) => s + r.categories.reduce((ss, c) => ss + c.questions.length, 0), 0);
  const doubles = data.rounds.reduce((s, r) =>
    s + r.categories.reduce((ss, c) => ss + c.questions.filter((q) => q.is_double).length, 0), 0);

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !importing) onClose(); }}>
      <DialogContent className="max-w-md bg-[#0F1050] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-russo text-white uppercase tracking-widest text-base">
            <FileJson className="w-5 h-5 text-[#FFDB58]" />
            Import JSON
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: data.rounds.length, label: "Rounds" },
              { value: totalCats, label: "Categories" },
              { value: totalQs, label: "Questions" },
            ].map((s) => (
              <div key={s.label} className="bg-white/5 rounded-xl p-3 text-center border border-white/8">
                <div className="font-russo text-2xl text-[#FFDB58]">{s.value}</div>
                <div className="text-[10px] text-white/40 font-chakra uppercase tracking-wider mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {doubles > 0 && (
            <div className="flex items-center gap-2 text-xs text-[#FFDB58]/70 font-chakra">
              <Star className="w-3 h-3 fill-[#FFDB58] text-[#FFDB58]" />
              {doubles} double point question{doubles !== 1 ? "s" : ""}
            </div>
          )}
          {data.final_jeopardy && (
            <div className="flex items-start gap-2 rounded-lg bg-[#FFDB58]/6 border border-[#FFDB58]/20 px-3 py-2.5">
              <Star className="w-3 h-3 fill-[#FFDB58] text-[#FFDB58] mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-xs font-russo text-[#FFDB58] uppercase tracking-wider">Final Jeopardy included</div>
                <div className="text-[10px] text-[#FFDB58]/60 font-chakra mt-0.5">Category: {data.final_jeopardy.category}</div>
              </div>
            </div>
          )}

          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {data.rounds.map((r, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/4 border border-white/8">
                <span className="text-xs font-russo text-white uppercase tracking-wider">{r.name}</span>
                <div className="flex items-center gap-2 text-[10px] text-white/30 font-chakra">
                  <span>{r.categories.length} cat</span>
                  <span>·</span>
                  <span>{r.categories.reduce((s, c) => s + c.questions.length, 0)} q</span>
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-white/30 font-chakra">
            These rounds will be <span className="text-white/50">appended</span> to any existing rounds.
          </p>

          <div className="flex items-center justify-between pt-1">
            <Button variant="ghost" onClick={onClose} disabled={importing}
              className="text-white/40 hover:text-white font-chakra">Cancel</Button>
            <Button onClick={onConfirm} disabled={importing} className="btn-gold h-9 px-5 rounded-lg text-sm gap-2">
              <Upload className="w-3.5 h-3.5" />
              {importing ? "Importing..." : "Import"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
