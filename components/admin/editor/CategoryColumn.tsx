"use client";

import { useState } from "react";
import { Category, Question } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Pencil, Star } from "lucide-react";

export default function CategoryColumn({
  category, onDeleteCategory, onRenameCategory, onAddQuestion, onEditQuestion, onDeleteQuestion,
}: {
  category: Category & { questions: Question[] };
  onDeleteCategory: () => void;
  onRenameCategory: (name: string) => void;
  onAddQuestion: () => void;
  onEditQuestion: (q: Question) => void;
  onDeleteQuestion: (id: string) => void;
}) {
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(category.name);

  function handleNameBlur() {
    setEditingName(false);
    if (name.trim() && name !== category.name) onRenameCategory(name.trim());
  }

  return (
    <div className="rounded-xl overflow-hidden border border-white/8 shadow-lg">
      <div className="p-3 group relative" style={{ background: "linear-gradient(180deg, #0A0A3E 0%, #0D1565 100%)" }}>
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FFDB58]/30 to-transparent" />
        <div className="flex items-center justify-between gap-2">
          {editingName ? (
            <Input value={name} onChange={(e) => setName(e.target.value)}
              onBlur={handleNameBlur}
              onKeyDown={(e) => { if (e.key === "Enter") handleNameBlur(); }}
              className="h-7 text-xs j-input px-2 flex-1 font-russo uppercase tracking-wider"
              autoFocus />
          ) : (
            <h3 className="text-xs font-russo text-white uppercase tracking-widest truncate flex-1 cursor-pointer"
              onDoubleClick={() => setEditingName(true)}>
              {category.name}
            </h3>
          )}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => setEditingName(true)}>
              <Pencil className="w-2.5 h-2.5 text-white/50 hover:text-white" />
            </button>
            <button onClick={onDeleteCategory}>
              <Trash2 className="w-2.5 h-2.5 text-white/50 hover:text-red-400" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-2 space-y-1.5 bg-[#0A0F35]">
        {category.questions.map((q) => (
          <QuestionTileAdmin key={q.id} question={q}
            onEdit={() => onEditQuestion(q)}
            onDelete={() => onDeleteQuestion(q.id)} />
        ))}
        <button onClick={onAddQuestion}
          className="w-full py-2.5 rounded-lg border border-dashed border-white/10 text-white/25 text-xs hover:border-[#FFDB58]/30 hover:text-[#FFDB58]/50 transition-all flex items-center justify-center gap-1 font-chakra">
          <Plus className="w-3 h-3" />
          Add Question
        </button>
      </div>
    </div>
  );
}

function QuestionTileAdmin({ question, onEdit, onDelete }: { question: Question; onEdit: () => void; onDelete: () => void }) {
  return (
    <div
      className="group flex items-center justify-between px-3 py-2 rounded-lg bg-white/3 hover:bg-[#0A0A3E]/30 cursor-pointer border border-transparent hover:border-[#FFDB58]/15 transition-all"
      onClick={onEdit}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm font-russo text-[#FFDB58] flex-shrink-0">${question.points}</span>
        {question.is_double && <Star className="w-3 h-3 text-[#FFDB58] fill-[#FFDB58] flex-shrink-0" />}
        <span className="text-xs text-white/40 truncate font-chakra">{question.text || "No text set"}</span>
      </div>
      <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="opacity-0 group-hover:opacity-100 ml-2 flex-shrink-0">
        <Trash2 className="w-3 h-3 text-white/30 hover:text-red-400" />
      </button>
    </div>
  );
}
