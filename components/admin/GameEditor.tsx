"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { GameWithRounds, Question, FinalJeopardyQuestion } from "@/lib/types";
import { formatDollars } from "@/lib/game-utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useConfirm } from "@/components/ui/confirm-dialog";
import TeamsEditor from "./editor/TeamsEditor";
import CategoryColumn from "./editor/CategoryColumn";
import QuestionEditor from "./editor/QuestionEditor";
import FinalJeopardyEditor from "./editor/FinalJeopardyEditor";
import JsonImport from "./editor/JsonImport";
import SessionLauncher from "./editor/SessionLauncher";
import EditableName from "./editor/EditableName";
import { useSaveStatus } from "./editor/save-status";

type Props = { game: GameWithRounds };
type Round = GameWithRounds["rounds"][number];
type CategoryWithClues = Round["categories"][number];

const FINAL = "final";
const UNDO_MS = 5000;

const clueCount = (categories: CategoryWithClues[]) => categories.reduce((n, c) => n + c.questions.length, 0);
const clues = (n: number) => `${n} clue${n === 1 ? "" : "s"}`;

export default function GameEditor({ game: initialGame }: Props) {
  const supabase = createClient();
  const [confirm, confirmDialog] = useConfirm();
  const { save, line: saveLine } = useSaveStatus();

  const [game, setGame] = useState(initialGame);
  const [selected, setSelected] = useState<string | null>(game.rounds[0]?.id ?? null);
  // A new clue is only a draft until Save clue, so Cancel leaves no empty clue on the board.
  const [editing, setEditing] = useState<{ question: Question; isNew: boolean } | null>(null);
  const [newCategory, setNewCategory] = useState<string | null>(null);

  const round = game.rounds.find((r) => r.id === selected);
  const mapRounds = (fn: (r: Round) => Round) => setGame((g) => ({ ...g, rounds: g.rounds.map(fn) }));
  const mapCategories = (fn: (c: CategoryWithClues) => CategoryWithClues) =>
    mapRounds((r) => ({ ...r, categories: r.categories.map(fn) }));

  // A deleted clue waits out its Undo before the database forgets it, so Undo also keeps its past answers.
  // Leaving the editor sends the waiting deletes at once.
  const pendingDeletes = useRef(new Map<string, () => void>());
  useEffect(() => {
    const pending = pendingDeletes.current;
    return () => pending.forEach((send) => send());
  }, []);

  // === Game ===
  function updateGame(fields: Partial<Pick<GameWithRounds, "title" | "wrong_answer_penalty" | "final_jeopardy_enabled">>) {
    setGame((g) => ({ ...g, ...fields }));
    if (fields.final_jeopardy_enabled) setSelected(FINAL);
    if (fields.final_jeopardy_enabled === false && selected === FINAL) setSelected(game.rounds[0]?.id ?? null);
    void save(async () => !(await supabase.from("games").update(fields).eq("id", game.id)).error);
  }

  function saveFinal(data: FinalJeopardyQuestion) {
    return save(async () => {
      const { error } = await supabase.from("games").update({ final_jeopardy_question: data }).eq("id", game.id);
      if (!error) setGame((g) => ({ ...g, final_jeopardy_question: data }));
      return !error;
    });
  }

  // === Rounds ===
  function addRound() {
    const order = game.rounds.length;
    void save(async () => {
      const { data, error } = await supabase
        .from("rounds")
        .insert({ game_id: game.id, name: `Round ${order + 1}`, order })
        .select()
        .single();
      if (error || !data) return false;
      setGame((g) => ({ ...g, rounds: [...g.rounds, { ...data, categories: [] }] }));
      setSelected(data.id);
      return true;
    });
  }

  function deleteRound(r: Round) {
    confirm({
      title: `Delete ${r.name} and its ${clues(clueCount(r.categories))}?`,
      description: "Its categories go too, and past games lose the answers to its clues.",
      confirm: "Delete",
      onConfirm: () =>
        save(async () => {
          const { error } = await supabase.from("rounds").delete().eq("id", r.id);
          if (error) return false;
          const remaining = game.rounds.filter((x) => x.id !== r.id);
          setGame((g) => ({ ...g, rounds: g.rounds.filter((x) => x.id !== r.id) }));
          setSelected(remaining[0]?.id ?? null);
          return true;
        }),
    });
  }

  function renameRound(id: string, name: string) {
    mapRounds((r) => (r.id === id ? { ...r, name } : r));
    void save(async () => !(await supabase.from("rounds").update({ name }).eq("id", id)).error);
  }

  // === Categories ===
  function addCategory(name: string) {
    if (!round || !name.trim()) return;
    const roundId = round.id;
    const order = round.categories.length;
    setNewCategory(null);
    void save(async () => {
      const { data, error } = await supabase
        .from("categories")
        .insert({ round_id: roundId, name: name.trim(), order })
        .select()
        .single();
      if (error || !data) return false;
      mapRounds((r) => (r.id === roundId ? { ...r, categories: [...r.categories, { ...data, questions: [] }] } : r));
      return true;
    });
  }

  function deleteCategory(c: CategoryWithClues) {
    confirm({
      title: `Delete category ${c.name} and its ${clues(c.questions.length)}?`,
      description: "Past games lose the answers to its clues.",
      confirm: "Delete",
      onConfirm: () =>
        save(async () => {
          const { error } = await supabase.from("categories").delete().eq("id", c.id);
          if (error) return false;
          mapRounds((r) => ({ ...r, categories: r.categories.filter((x) => x.id !== c.id) }));
          return true;
        }),
    });
  }

  function renameCategory(id: string, name: string) {
    mapCategories((c) => (c.id === id ? { ...c, name } : c));
    void save(async () => !(await supabase.from("categories").update({ name }).eq("id", id)).error);
  }

  // === Clues ===
  function newClue(c: CategoryWithClues) {
    const order = c.questions.length;
    setEditing({
      isNew: true,
      question: {
        id: crypto.randomUUID(),
        category_id: c.id,
        points: (order + 1) * 100,
        text: "",
        answer: "",
        order,
        is_double: false,
        double_type: null,
        double_max_wager: null,
        image_url: null,
        created_at: new Date().toISOString(),
      },
    });
  }

  async function saveClue(q: Question) {
    const fields = {
      text: q.text,
      answer: q.answer,
      points: q.points,
      is_double: q.is_double,
      double_type: q.double_type,
      double_max_wager: q.double_max_wager,
      image_url: q.image_url,
    };
    const isNew = editing?.isNew ?? false;
    const oldImage = editing?.question.image_url;
    return save(async () => {
      const { error } = isNew
        ? await supabase.from("questions").insert({ ...fields, id: q.id, category_id: q.category_id, order: q.order })
        : await supabase.from("questions").update(fields).eq("id", q.id);
      if (error) return false;

      // The dialog only drops an image from its draft. The stored file goes once the clue no longer points at
      // it, so Cancel never leaves a clue showing a deleted image.
      const oldPath = oldImage?.split("/question-images/")[1];
      if (oldPath && oldImage !== q.image_url) await supabase.storage.from("question-images").remove([oldPath]);

      mapCategories((c) =>
        c.id !== q.category_id
          ? c
          : { ...c, questions: isNew ? [...c.questions, q] : c.questions.map((x) => (x.id === q.id ? q : x)) }
      );
      setEditing(null);
      return true;
    });
  }

  function deleteClue(q: Question, category: string) {
    const index = game.rounds.flatMap((r) => r.categories).find((c) => c.id === q.category_id)?.questions.indexOf(q) ?? 0;
    const remove = () =>
      mapCategories((c) => (c.id === q.category_id ? { ...c, questions: c.questions.filter((x) => x.id !== q.id) } : c));
    const restore = () =>
      mapCategories((c) =>
        c.id !== q.category_id || c.questions.some((x) => x.id === q.id)
          ? c
          : { ...c, questions: [...c.questions.slice(0, index), q, ...c.questions.slice(index)] }
      );

    remove();
    const send = () => {
      clearTimeout(timer);
      pendingDeletes.current.delete(q.id);
      void save(async () => {
        const { error } = await supabase.from("questions").delete().eq("id", q.id);
        (error ? restore : remove)();
        return !error;
      });
    };
    const timer = setTimeout(send, UNDO_MS);
    pendingDeletes.current.set(q.id, send);
    toast(`Deleted ${category} ${formatDollars(q.points)}`, {
      duration: UNDO_MS,
      action: {
        label: "Undo",
        onClick: () => {
          clearTimeout(timer);
          pendingDeletes.current.delete(q.id);
          restore();
        },
      },
    });
  }

  const finalReady = !!game.final_jeopardy_question;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Link href="/admin/dashboard" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-3 self-start" })}>
            <ArrowLeft aria-hidden />
            Games
          </Link>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3">
            <EditableName
              as="h1"
              value={game.title}
              renameLabel="Rename game"
              fieldLabel="Game title"
              onSave={(title) => updateGame({ title })}
              className="font-russo text-title break-words text-fg uppercase"
            />
            {saveLine}
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <JsonImport
            game={game}
            onImported={(imported) => {
              setSelected(imported.rounds[game.rounds.length]?.id ?? selected);
              setGame(imported);
            }}
          />
          <SessionLauncher game={game} className="w-full sm:w-auto sm:max-w-56" />
        </div>
      </header>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="flex w-full flex-col gap-6 rounded-lg border border-line bg-ink-850 p-4 lg:sticky lg:top-4 lg:w-72 lg:shrink-0">
          <nav aria-labelledby="rounds-heading" className="flex flex-col gap-2">
            <h2 id="rounds-heading" className="text-sm font-semibold text-fg-2">
              Rounds
            </h2>
            <ul className="flex flex-col gap-1">
              {game.rounds.map((r) => (
                <li key={r.id}>
                  <SidebarItem
                    current={r.id === selected}
                    onClick={() => setSelected(r.id)}
                    name={r.name}
                    meta={`${r.categories.length} ${r.categories.length === 1 ? "category" : "categories"}`}
                  />
                </li>
              ))}
              {game.final_jeopardy_enabled && (
                <li>
                  <SidebarItem
                    current={selected === FINAL}
                    onClick={() => setSelected(FINAL)}
                    name="Final round"
                    meta={finalReady ? "Ready" : "No clue yet"}
                  />
                </li>
              )}
            </ul>
            <Button variant="ghost" onClick={addRound} className="justify-start">
              <Plus aria-hidden />
              Add round
            </Button>
          </nav>

          <section aria-labelledby="settings-heading" className="flex flex-col gap-3">
            <h2 id="settings-heading" className="text-sm font-semibold text-fg-2">
              Settings
            </h2>
            <Setting
              label="Wrong answers cost points"
              hint="A wrong answer takes the clue's value off the team's score."
              checked={game.wrong_answer_penalty}
              onChange={(v) => updateGame({ wrong_answer_penalty: v })}
            />
            <Setting
              label="Final Jeopardy round"
              hint="Ends the game with one clue every team bets on."
              checked={game.final_jeopardy_enabled}
              onChange={(v) => updateGame({ final_jeopardy_enabled: v })}
            />
          </section>

          <TeamsEditor
            gameId={game.id}
            teams={game.teams}
            setTeams={(update) => setGame((g) => ({ ...g, teams: update(g.teams) }))}
            save={save}
            confirm={confirm}
          />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {selected === FINAL && game.final_jeopardy_enabled ? (
            <FinalJeopardyEditor question={game.final_jeopardy_question ?? null} onSave={saveFinal} />
          ) : !round ? (
            <Empty title="No rounds yet" text="Add a round, or import a JSON file built from the template.">
              <Button onClick={addRound}>
                <Plus aria-hidden />
                Add round
              </Button>
            </Empty>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <EditableName
                  key={round.id}
                  value={round.name}
                  renameLabel="Rename round"
                  fieldLabel="Round name"
                  onSave={(name) => renameRound(round.id, name)}
                  className="truncate text-xl leading-7 font-bold text-fg"
                />
                <div className="flex items-center gap-2 sm:ml-auto">
                  <Button variant="ghost" size="sm" onClick={() => deleteRound(round)} aria-label={`Delete ${round.name}`}>
                    <Trash2 aria-hidden />
                    Delete round
                  </Button>
                  <Button variant="secondary" onClick={() => setNewCategory("")}>
                    <Plus aria-hidden />
                    Add category
                  </Button>
                </div>
              </div>

              {newCategory !== null && (
                <form
                  className="flex flex-wrap items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addCategory(newCategory);
                  }}
                >
                  <Input
                    autoFocus
                    aria-label="New category name"
                    placeholder="Category name"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && setNewCategory(null)}
                    className="w-64 max-w-full"
                  />
                  <Button type="submit" disabled={!newCategory.trim()}>
                    Add
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setNewCategory(null)}>
                    Cancel
                  </Button>
                </form>
              )}

              {round.categories.length === 0 ? (
                newCategory === null && (
                  <Empty title={`No categories in ${round.name} yet`} text="Each category becomes a column on the TV board.">
                    <Button onClick={() => setNewCategory("")}>
                      <Plus aria-hidden />
                      Add category
                    </Button>
                  </Empty>
                )
              ) : (
                // One column per category, as on the TV. Past what fits, the board scrolls sideways; a phone
                // shows one category under another.
                <div className="-mx-1 overflow-x-auto px-1 pb-2">
                  <div
                    className="grid grid-cols-1 items-start gap-3 sm:grid-cols-(--board-columns)"
                    style={{ "--board-columns": `repeat(${round.categories.length}, minmax(180px, 1fr))` } as React.CSSProperties}
                  >
                    {round.categories.map((category) => (
                      <CategoryColumn
                        key={category.id}
                        category={category}
                        onDeleteCategory={() => deleteCategory(category)}
                        onRenameCategory={(name) => renameCategory(category.id, name)}
                        onAddQuestion={() => newClue(category)}
                        onEditQuestion={(question) => setEditing({ question, isNew: false })}
                        onDeleteQuestion={(q) => deleteClue(q, category.name)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {editing && (
        <QuestionEditor
          question={editing.question}
          isNew={editing.isNew}
          category={game.rounds.flatMap((r) => r.categories).find((c) => c.id === editing.question.category_id)?.name ?? ""}
          onSave={saveClue}
          onClose={() => setEditing(null)}
        />
      )}
      {confirmDialog}
    </div>
  );
}

function SidebarItem({ current, onClick, name, meta }: { current: boolean; onClick: () => void; name: string; meta: string }) {
  return (
    <button
      type="button"
      aria-current={current ? "page" : undefined}
      onClick={onClick}
      className={`flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left transition-[background-color,box-shadow] duration-150 ease-out ${
        current ? "bg-ink-700 shadow-[inset_0_0_0_2px_var(--color-gold)]" : "hover:bg-ink-800"
      }`}
    >
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{name}</span>
      <span className="shrink-0 text-xs text-fg-3">{meta}</span>
    </button>
  );
}

function Setting({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = `setting-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-fg">
          {label}
        </label>
        <p id={`${id}-hint`} className="text-xs text-fg-3">
          {hint}
        </p>
      </div>
      <Switch id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} aria-describedby={`${id}-hint`} className="mt-0.5" />
    </div>
  );
}

function Empty({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line-strong px-6 py-12 text-center">
      <p className="text-lg font-bold text-fg">{title}</p>
      <p className="text-base text-fg-2">{text}</p>
      {children}
    </div>
  );
}
