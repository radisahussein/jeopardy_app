"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FinalJeopardyQuestion } from "@/lib/types";

export default function FinalJeopardyEditor({
  question,
  onSave,
}: {
  question: FinalJeopardyQuestion | null;
  onSave: (data: FinalJeopardyQuestion) => Promise<boolean>;
}) {
  const [category, setCategory] = useState(question?.category ?? "");
  const [text, setText] = useState(question?.text ?? "");
  const [answer, setAnswer] = useState(question?.answer ?? "");
  const [saving, setSaving] = useState(false);

  const draft = { category: category.trim(), text: text.trim(), answer: answer.trim() };
  const missing = [!draft.category && "category", !draft.text && "clue", !draft.answer && "answer"].filter((w) => w !== false);
  const missingList = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}` : missing[0];
  const unchanged =
    question !== null && draft.category === question.category && draft.text === question.text && draft.answer === question.answer;

  async function save() {
    setSaving(true);
    await onSave(draft);
    setSaving(false);
  }

  return (
    <section aria-labelledby="final-heading" className="flex max-w-2xl flex-col gap-5 rounded-lg border border-line bg-ink-850 p-5">
      <div className="flex flex-col gap-1">
        <h2 id="final-heading" className="text-xl font-bold text-fg">
          Final round
        </h2>
        <p className="text-base text-fg-2">
          The TV shows the category while teams bet, then the clue. Every team answers, and each bet is won or lost.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="final-category">Category</Label>
        <Input id="final-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="World History" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="final-clue">Clue</Label>
        <Textarea
          id="final-clue"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="This 1815 battle ended Napoleon's rule."
          rows={4}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="final-answer">Answer</Label>
        <Input
          id="final-answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="The Battle of Waterloo"
          aria-describedby="final-answer-hint"
        />
        <p id="final-answer-hint" className="text-sm text-fg-3">
          Your phone shows it during the clue. The TV shows it when you reveal the answer.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={saving || missing.length > 0 || unchanged} aria-busy={saving || undefined}>
          {saving ? "Saving…" : "Save final round"}
        </Button>
        <p aria-live="polite" className="text-sm text-fg-3">
          {missing.length > 0
            ? `Add the ${missingList} to save.`
            : unchanged
              ? "No changes to save."
              : null}
        </p>
      </div>
    </section>
  );
}
