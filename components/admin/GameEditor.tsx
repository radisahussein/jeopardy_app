"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { GameWithRounds, Round, Category, Question, FinalJeopardyQuestion } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, ArrowLeft, Star, ChevronRight, FileJson, Check, Settings2 } from "lucide-react";
import Link from "next/link";
import TeamsEditor from "./editor/TeamsEditor";
import CategoryColumn from "./editor/CategoryColumn";
import QuestionEditor from "./editor/QuestionEditor";
import FinalJeopardyEditor from "./editor/FinalJeopardyEditor";
import JsonImport from "./editor/JsonImport";
import SessionLauncher from "./editor/SessionLauncher";

type Props = { game: GameWithRounds };

export default function GameEditor({ game: initialGame }: Props) {
  const supabase = createClient();

  const [game, setGame] = useState(initialGame);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(game.rounds[0]?.id ?? null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  const selectedRound = game.rounds.find((r) => r.id === selectedRoundId);

  // === Game settings ===
  async function updateGameSettings(fields: { wrong_answer_penalty?: boolean; final_jeopardy_enabled?: boolean }) {
    const { error } = await supabase.from("games").update(fields).eq("id", game.id);
    if (error) { toast.error("Failed to update settings"); return; }
    setGame((g) => ({ ...g, ...fields }));
    if (fields.final_jeopardy_enabled) setSelectedRoundId("__fj__");
  }

  async function updateFinalJeopardyQuestion(data: FinalJeopardyQuestion | null) {
    const { error } = await supabase
      .from("games")
      .update({ final_jeopardy_question: data })
      .eq("id", game.id);
    if (error) { toast.error("Failed to save Final Jeopardy"); return; }
    setGame((g) => ({ ...g, final_jeopardy_question: data }));
    toast.success("Final Jeopardy saved");
  }

  // === Round CRUD ===
  async function addRound() {
    const order = game.rounds.length;
    const { data, error } = await supabase
      .from("rounds")
      .insert({ game_id: game.id, name: `Round ${order + 1}`, order })
      .select()
      .single();

    if (error || !data) { toast.error("Failed to add round"); return; }
    const newRound = { ...data, categories: [] };
    setGame((g) => ({ ...g, rounds: [...g.rounds, newRound] }));
    setSelectedRoundId(data.id);
    toast.success("Round added");
  }

  async function deleteRound(roundId: string) {
    if (game.rounds.length <= 1) { toast.error("Game must have at least one round"); return; }
    const round = game.rounds.find((r) => r.id === roundId);
    const questions = round?.categories.reduce((n, c) => n + c.questions.length, 0) ?? 0;
    if (!confirm(`Delete "${round?.name}", its categories and its ${questions} question${questions === 1 ? "" : "s"}? Answers to them are also removed from past sessions' stats.`)) return;
    const { error } = await supabase.from("rounds").delete().eq("id", roundId);
    if (error) { toast.error("Failed to delete round"); return; }
    const remaining = game.rounds.filter((r) => r.id !== roundId);
    setGame((g) => ({ ...g, rounds: remaining }));
    setSelectedRoundId(remaining[0]?.id ?? null);
    toast.success("Round deleted");
  }

  async function updateRoundName(roundId: string, name: string) {
    const { error } = await supabase.from("rounds").update({ name }).eq("id", roundId);
    if (error) { toast.error("Failed to update round"); return; }
    setGame((g) => ({ ...g, rounds: g.rounds.map((r) => r.id === roundId ? { ...r, name } : r) }));
  }

  // === Category CRUD ===
  async function addCategory() {
    if (!selectedRoundId || !newCategoryName.trim()) return;
    const order = selectedRound?.categories.length ?? 0;

    const { data, error } = await supabase
      .from("categories")
      .insert({ round_id: selectedRoundId, name: newCategoryName.trim(), order })
      .select()
      .single();

    if (error || !data) { toast.error("Failed to add category"); return; }

    const newCat = { ...data, questions: [] };
    setGame((g) => ({
      ...g,
      rounds: g.rounds.map((r) =>
        r.id === selectedRoundId ? { ...r, categories: [...r.categories, newCat] } : r
      ),
    }));
    setNewCategoryName("");
    setAddingCategory(false);
    toast.success("Category added");
  }

  async function deleteCategory(categoryId: string) {
    const category = selectedRound?.categories.find((c) => c.id === categoryId);
    const questions = category?.questions.length ?? 0;
    if (!confirm(`Delete "${category?.name}" and its ${questions} question${questions === 1 ? "" : "s"}? Answers to them are also removed from past sessions' stats.`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", categoryId);
    if (error) { toast.error("Failed to delete category"); return; }
    setGame((g) => ({
      ...g,
      rounds: g.rounds.map((r) =>
        r.id === selectedRoundId
          ? { ...r, categories: r.categories.filter((c) => c.id !== categoryId) }
          : r
      ),
    }));
    toast.success("Category deleted");
  }

  async function updateCategoryName(categoryId: string, name: string) {
    const { error } = await supabase.from("categories").update({ name }).eq("id", categoryId);
    if (error) { toast.error("Failed to update category"); return; }
    setGame((g) => ({
      ...g,
      rounds: g.rounds.map((r) => ({
        ...r,
        categories: r.categories.map((c) => c.id === categoryId ? { ...c, name } : c),
      })),
    }));
  }

  // === Question CRUD ===
  async function addQuestion(categoryId: string) {
    const cat = selectedRound?.categories.find((c) => c.id === categoryId);
    const order = cat?.questions.length ?? 0;
    const points = (order + 1) * 100;

    const { data, error } = await supabase
      .from("questions")
      .insert({ category_id: categoryId, points, order })
      .select()
      .single();

    if (error || !data) { toast.error("Failed to add question"); return; }

    setGame((g) => ({
      ...g,
      rounds: g.rounds.map((r) => ({
        ...r,
        categories: r.categories.map((c) =>
          c.id === categoryId ? { ...c, questions: [...c.questions, data] } : c
        ),
      })),
    }));
    setEditingQuestion(data);
  }

  async function saveQuestion(q: Question) {
    const { error } = await supabase
      .from("questions")
      .update({
        text: q.text,
        answer: q.answer,
        points: q.points,
        is_double: q.is_double,
        double_type: q.is_double ? q.double_type : null,
        double_max_wager: q.is_double && q.double_type === "static_max" ? q.double_max_wager : null,
        image_url: q.image_url ?? null,
      })
      .eq("id", q.id);

    if (error) { toast.error("Failed to save question"); return; }

    // The dialog only drops an image from its draft. The stored file goes once the question no longer points
    // at it, so Cancel never leaves a question showing a deleted image.
    const oldImage = editingQuestion?.image_url;
    const oldPath = oldImage?.split("/question-images/")[1];
    if (oldPath && oldImage !== q.image_url) await supabase.storage.from("question-images").remove([oldPath]);

    setGame((g) => ({
      ...g,
      rounds: g.rounds.map((r) => ({
        ...r,
        categories: r.categories.map((c) => ({
          ...c,
          questions: c.questions.map((question) => question.id === q.id ? q : question),
        })),
      })),
    }));
    setEditingQuestion(null);
    toast.success("Question saved");
  }

  async function deleteQuestion(questionId: string, categoryId: string) {
    const { error } = await supabase.from("questions").delete().eq("id", questionId);
    if (error) { toast.error("Failed to delete question"); return; }

    setGame((g) => ({
      ...g,
      rounds: g.rounds.map((r) => ({
        ...r,
        categories: r.categories.map((c) =>
          c.id === categoryId
            ? { ...c, questions: c.questions.filter((q) => q.id !== questionId) }
            : c
        ),
      })),
    }));
    if (editingQuestion?.id === questionId) setEditingQuestion(null);
    toast.success("Question deleted");
  }

  // ── Render ──────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin/dashboard">
            <Button variant="ghost" size="sm" className="text-white/40 hover:text-white hover:bg-white/5 gap-1.5 -ml-2 font-chakra">
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </Button>
          </Link>
          <div className="h-4 w-px bg-white/15" />
          <h1 className="font-russo text-lg text-white uppercase tracking-widest">{game.title}</h1>
          {game.wrong_answer_penalty && (
            <span className="text-[9px] font-chakra font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#FFDB58]/10 text-[#FFDB58]/60 border border-[#FFDB58]/20">Penalty</span>
          )}
          {game.final_jeopardy_enabled && (
            <span className="text-[9px] font-chakra font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#FFDB58]/10 text-[#FFDB58]/60 border border-[#FFDB58]/20">Final Jeopardy</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <JsonImport
            game={game}
            onImported={(imported) => {
              setGame(imported);
              if (!selectedRoundId) setSelectedRoundId(imported.rounds[0]?.id ?? null);
            }}
          />
          <SessionLauncher game={game} />
        </div>
      </div>

      <div className="flex gap-5">
        {/* Left sidebar */}
        <div className="w-64 flex-shrink-0">
          <div className="j-card overflow-hidden">
            {/* Rounds */}
            <div className="px-3 py-2.5 border-b border-white/8 flex items-center justify-between">
              <span className="text-[10px] font-russo text-[#FFDB58]/70 uppercase tracking-widest">Rounds</span>
              <Button variant="ghost" size="sm" onClick={addRound}
                className="h-6 w-6 p-0 text-white/30 hover:text-[#FFDB58] hover:bg-[#FFDB58]/10">
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="p-1.5 space-y-0.5">
              {game.rounds.map((round) => (
                <RoundItem
                  key={round.id}
                  round={round}
                  isSelected={round.id === selectedRoundId}
                  onSelect={() => setSelectedRoundId(round.id)}
                  onDelete={() => deleteRound(round.id)}
                  onRename={(name) => updateRoundName(round.id, name)}
                />
              ))}
              {game.rounds.length === 0 && (
                <p className="text-[10px] text-white/20 text-center py-2 font-chakra">No rounds</p>
              )}
              {game.final_jeopardy_enabled && (
                <button
                  onClick={() => setSelectedRoundId("__fj__")}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-left transition-all mt-1 border-t border-white/8 pt-2 ${
                    selectedRoundId === "__fj__"
                      ? "bg-[#FFDB58]/10 text-[#FFDB58]"
                      : "text-[#FFDB58]/50 hover:text-[#FFDB58] hover:bg-[#FFDB58]/5"
                  }`}
                >
                  <Star className="w-3 h-3 fill-current flex-shrink-0" />
                  <span className="text-[10px] font-russo uppercase tracking-widest">Final Jeopardy</span>
                  {game.final_jeopardy_question && (
                    <Check className="w-2.5 h-2.5 ml-auto flex-shrink-0 opacity-60" />
                  )}
                </button>
              )}
            </div>

            {/* Settings */}
            <div className="border-t border-white/8 px-3 py-2.5">
              <div className="flex items-center gap-1.5 mb-2.5">
                <Settings2 className="w-3 h-3 text-[#FFDB58]/50" />
                <span className="text-[10px] font-russo text-[#FFDB58]/70 uppercase tracking-widest">Settings</span>
              </div>
              <div className="space-y-2">
                <SidebarToggle
                  label="Wrong Answer Penalty"
                  enabled={game.wrong_answer_penalty}
                  onChange={(v) => updateGameSettings({ wrong_answer_penalty: v })}
                />
                <SidebarToggle
                  label="Final Jeopardy"
                  enabled={game.final_jeopardy_enabled}
                  onChange={(v) => updateGameSettings({ final_jeopardy_enabled: v })}
                />
              </div>
            </div>

            <TeamsEditor
              gameId={game.id}
              teams={game.teams}
              setTeams={(update) => setGame((g) => ({ ...g, teams: update(g.teams) }))}
            />
          </div>
        </div>

        {/* Main: categories grid or FJ editor */}
        <div className="flex-1 min-w-0">
          {selectedRoundId === "__fj__" ? (
            <FinalJeopardyEditor
              question={game.final_jeopardy_question ?? null}
              onSave={updateFinalJeopardyQuestion}
            />
          ) : !selectedRound ? (
            <div className="j-card p-12 text-center" style={{ borderStyle: "dashed" }}>
              <p className="text-white/30 font-chakra">No rounds yet. Add a round or import JSON to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-russo text-sm text-white/70 uppercase tracking-widest">{selectedRound.name}</h2>
                {addingCategory ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Category name"
                      className="j-input h-8 w-48 text-sm font-chakra"
                      onKeyDown={(e) => { if (e.key === "Enter") addCategory(); if (e.key === "Escape") setAddingCategory(false); }}
                      autoFocus
                    />
                    <Button size="sm" onClick={addCategory} className="h-8 btn-gold px-3 rounded-lg text-xs">Add</Button>
                    <Button size="sm" variant="ghost" onClick={() => setAddingCategory(false)}
                      className="h-8 text-white/40 hover:text-white font-chakra">Cancel</Button>
                  </div>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setAddingCategory(true)}
                    className="gap-1.5 text-xs font-chakra text-white/40 hover:text-[#FFDB58] hover:bg-[#FFDB58]/5 border border-white/10 hover:border-[#FFDB58]/20 h-8">
                    <Plus className="w-3.5 h-3.5" />
                    Add Category
                  </Button>
                )}
              </div>

              {selectedRound.categories.length === 0 ? (
                <div className="j-card p-12 text-center" style={{ borderStyle: "dashed" }}>
                  <FileJson className="w-8 h-8 text-white/15 mx-auto mb-3" />
                  <p className="text-white/30 text-sm font-chakra mb-1">No categories yet.</p>
                  <p className="text-white/20 text-xs font-chakra">Add a category manually or import a JSON file.</p>
                </div>
              ) : (
                <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(selectedRound.categories.length, 4)}, minmax(0, 1fr))` }}>
                  {selectedRound.categories.map((category) => (
                    <CategoryColumn
                      key={category.id}
                      category={category}
                      onDeleteCategory={() => deleteCategory(category.id)}
                      onRenameCategory={(name) => updateCategoryName(category.id, name)}
                      onAddQuestion={() => addQuestion(category.id)}
                      onEditQuestion={setEditingQuestion}
                      onDeleteQuestion={(qId) => deleteQuestion(qId, category.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Question editor dialog */}
      {editingQuestion && (
        <QuestionEditor
          question={editingQuestion}
          onSave={saveQuestion}
          onClose={() => setEditingQuestion(null)}
        />
      )}

    </div>
  );
}

function SidebarToggle({
  label, enabled, onChange,
}: {
  label: string; enabled: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div
      onClick={() => onChange(!enabled)}
      className="flex items-center gap-2 cursor-pointer group"
    >
      <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-all ${
        enabled ? "bg-[#FFDB58] border-[#FFDB58]" : "border-white/20 bg-transparent group-hover:border-white/40"
      }`}>
        {enabled && <Check className="w-2.5 h-2.5 text-[#191970]" />}
      </div>
      <span className="text-[10px] text-white/50 group-hover:text-white/70 font-chakra transition-colors">{label}</span>
    </div>
  );
}

function RoundItem({
  round, isSelected, onSelect, onDelete, onRename,
}: {
  round: Round & { categories: Category[] };
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRename: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(round.name);

  function handleBlur() {
    setEditing(false);
    if (name.trim() && name !== round.name) onRename(name.trim());
  }

  return (
    <div
      className={`group flex items-center gap-1.5 px-2.5 py-2 rounded-lg cursor-pointer transition-all ${
        isSelected
          ? "bg-[#FFDB58]/10 border border-[#FFDB58]/25 shadow-[0_0_8px_rgba(255,219,88,0.1)]"
          : "hover:bg-white/5 border border-transparent"
      }`}
      onClick={() => { if (!editing) onSelect(); }}
    >
      {editing ? (
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={(e) => { if (e.key === "Enter") handleBlur(); if (e.key === "Escape") { setName(round.name); setEditing(false); } }}
          className="h-6 text-xs px-1.5 flex-1 j-input font-chakra"
          autoFocus
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <>
          <ChevronRight className={`w-3 h-3 flex-shrink-0 transition-transform ${isSelected ? "rotate-90 text-[#FFDB58]" : "text-white/20"}`} />
          <span className={`text-xs font-russo uppercase tracking-wide truncate flex-1 ${isSelected ? "text-[#FFDB58]" : "text-white/60"}`}>{round.name}</span>
          <span className={`text-[10px] flex-shrink-0 font-chakra ${isSelected ? "text-[#FFDB58]/60" : "text-white/20"}`}>{round.categories.length}</span>
          <button onClick={(e) => { e.stopPropagation(); setEditing(true); }}
            className="opacity-0 group-hover:opacity-100 transition-opacity">
            <Pencil className="w-2.5 h-2.5 text-white/30 hover:text-white/70" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="opacity-0 group-hover:opacity-100 transition-opacity">
            <Trash2 className="w-2.5 h-2.5 text-white/30 hover:text-red-400" />
          </button>
        </>
      )}
    </div>
  );
}
