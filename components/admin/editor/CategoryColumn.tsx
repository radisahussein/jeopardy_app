"use client";

import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { Category, Question } from "@/lib/types";
import { formatDollars } from "@/lib/game-utils";
import { Button } from "@/components/ui/button";
import EditableName from "./EditableName";

// Controls that show on hover, stay while anything in their group has focus, and always show on touch
// screens, where there is no hover.
const REVEAL = "opacity-0 transition-opacity duration-150 focus-visible:opacity-100 [@media(hover:none)]:opacity-100";

export default function CategoryColumn({
  category, onDeleteCategory, onRenameCategory, onAddQuestion, onEditQuestion, onDeleteQuestion,
}: {
  category: Category & { questions: Question[] };
  onDeleteCategory: () => void;
  onRenameCategory: (name: string) => void;
  onAddQuestion: () => void;
  onEditQuestion: (q: Question) => void;
  onDeleteQuestion: (q: Question) => void;
}) {
  return (
    <section aria-label={category.name} className="group/cat flex min-w-0 flex-col rounded-lg border border-line bg-ink-850">
      <header className="flex min-h-12 items-center gap-1 border-b border-line py-1 pr-1 pl-3">
        <EditableName
          as="h3"
          compact
          value={category.name}
          renameLabel={`Rename category ${category.name}`}
          fieldLabel="Category name"
          onSave={onRenameCategory}
          className="truncate text-base font-bold text-fg"
          buttonClassName={`${REVEAL} group-hover/cat:opacity-100 group-focus-within/cat:opacity-100`}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete category ${category.name}`}
          onClick={onDeleteCategory}
          className={`ml-auto size-8 shrink-0 pointer-coarse:size-10 ${REVEAL} group-hover/cat:opacity-100 group-focus-within/cat:opacity-100`}
        >
          <Trash2 aria-hidden />
        </Button>
      </header>

      <ul className="flex flex-col gap-1.5 p-2">
        {category.questions.map((q) => (
          <li key={q.id} className="group/clue relative">
            <button
              type="button"
              onClick={() => onEditQuestion(q)}
              className="flex w-full flex-col gap-1 rounded-md border border-transparent bg-ink-800 px-3 py-2.5 text-left transition-[background-color,border-color] duration-150 ease-out hover:border-line-strong hover:bg-ink-700"
            >
              <span className="flex items-center gap-2 pr-8">
                <span className="font-russo text-base leading-5 text-gold tabular-nums">{formatDollars(q.points)}</span>
                {q.image_url && (
                  <>
                    <ImageIcon aria-hidden className="size-4 text-fg-3" />
                    <span className="sr-only">, with a picture</span>
                  </>
                )}
                {q.is_double && (
                  <span className="rounded-sm bg-gold px-1.5 text-xs leading-[18px] font-bold text-on-gold">
                    2×<span className="sr-only"> double points</span>
                  </span>
                )}
              </span>
              <span className={`line-clamp-2 text-sm leading-5 ${q.text ? "text-fg-2" : "text-fg-3"}`}>
                {q.text || "No clue written yet"}
              </span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${category.name} ${formatDollars(q.points)} clue`}
              onClick={() => onDeleteQuestion(q)}
              className={`absolute top-1 right-1 size-8 ${REVEAL} group-hover/clue:opacity-100 group-focus-within/clue:opacity-100`}
            >
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={onAddQuestion}
            aria-label={`Add clue to ${category.name}`}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-line-strong text-sm font-semibold text-fg-2 transition-colors duration-150 ease-out hover:border-gold hover:text-fg"
          >
            <Plus aria-hidden className="size-4" />
            Add clue
          </button>
        </li>
      </ul>
    </section>
  );
}
