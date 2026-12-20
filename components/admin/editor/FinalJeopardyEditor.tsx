"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Star } from "lucide-react";

export default function FinalJeopardyEditor({
  question,
  onSave,
}: {
  question: { category: string; text: string; answer: string } | null;
  onSave: (data: { category: string; text: string; answer: string } | null) => Promise<void>;
}) {
  const [category, setCategory] = useState(question?.category ?? "");
  const [text, setText] = useState(question?.text ?? "");
  const [answer, setAnswer] = useState(question?.answer ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!category.trim() || !text.trim() || !answer.trim()) {
      return;
    }
    setSaving(true);
    await onSave({ category: category.trim(), text: text.trim(), answer: answer.trim() });
    setSaving(false);
  }

  return (
    <div className="j-card p-6 space-y-5">
      <div className="flex items-center gap-2 mb-1">
        <Star className="w-4 h-4 text-[#FFDB58] fill-[#FFDB58]" />
        <h2 className="font-russo text-sm text-[#FFDB58] uppercase tracking-widest">Final Jeopardy</h2>
      </div>
      <p className="text-xs text-white/30 font-chakra -mt-3">
        Category shown during wagering. Question revealed after all wagers are placed.
      </p>

      <div className="space-y-1.5">
        <Label className="text-[10px] font-russo text-white/50 uppercase tracking-widest">Category</Label>
        <Input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="e.g. World History"
          className="j-input font-chakra"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-[10px] font-russo text-white/50 uppercase tracking-widest">Question</Label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="This battle in 1815 ended Napoleon's rule..."
          rows={4}
          className="w-full rounded-lg px-3 py-2.5 text-sm font-chakra text-white bg-[#0A0A3E] border border-white/10 focus:border-[#FFDB58]/40 focus:outline-none focus:ring-0 resize-none placeholder:text-white/20 transition-colors"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-[10px] font-russo text-white/50 uppercase tracking-widest">Answer</Label>
        <Input
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="The Battle of Waterloo"
          className="j-input font-chakra"
        />
      </div>

      <Button
        onClick={handleSave}
        disabled={saving || !category.trim() || !text.trim() || !answer.trim()}
        className="btn-gold h-10 px-6 rounded-lg font-russo uppercase tracking-widest text-sm disabled:opacity-40"
      >
        {saving ? "Saving..." : question ? "Update Final Jeopardy" : "Save Final Jeopardy"}
      </Button>
    </div>
  );
}
