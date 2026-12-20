"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Question } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Star, ImageIcon, X } from "lucide-react";

export default function QuestionEditor({ question: initialQ, onSave, onClose }: { question: Question; onSave: (q: Question) => void; onClose: () => void }) {
  const [q, setQ] = useState(initialQ);
  const [uploading, setUploading] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  function update(fields: Partial<Question>) { setQ((prev) => ({ ...prev, ...fields })); }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10 MB");
      return;
    }
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${q.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("question-images").upload(path, file, { upsert: true });
    if (error) {
      toast.error("Image upload failed");
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("question-images").getPublicUrl(path);
    update({ image_url: data.publicUrl });
    setUploading(false);
    e.target.value = "";
  }

  async function removeImage() {
    if (!q.image_url) return;
    const path = q.image_url.split("/question-images/")[1];
    if (path) await supabase.storage.from("question-images").remove([path]);
    update({ image_url: null });
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-lg bg-[#0F1050] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="font-russo text-white uppercase tracking-widest text-base">Edit Question</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-russo text-white/50 uppercase tracking-wider">Point Value</Label>
              <Input type="number" value={q.points}
                onChange={(e) => update({ points: parseInt(e.target.value) || 0 })}
                className="j-input h-9 font-russo text-[#FFDB58]" min={0} step={100} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-russo text-white/50 uppercase tracking-wider">Display Order</Label>
              <Input type="number" value={q.order}
                onChange={(e) => update({ order: parseInt(e.target.value) || 0 })}
                className="j-input h-9 font-chakra" min={0} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-russo text-white/50 uppercase tracking-wider">Question Text</Label>
            <textarea value={q.text} onChange={(e) => update({ text: e.target.value })}
              placeholder="Enter the question text..."
              rows={3}
              className="w-full px-3 py-2.5 text-sm rounded-lg resize-none font-chakra bg-white/6 border border-white/12 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[#FFDB58]/20 focus:border-[#FFDB58]/50" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-russo text-white/50 uppercase tracking-wider">Answer (host only)</Label>
            <Input value={q.answer} onChange={(e) => update({ answer: e.target.value })}
              placeholder="The correct answer..."
              className="j-input h-9 font-chakra" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-russo text-white/50 uppercase tracking-wider">Image (optional)</Label>
            <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            {q.image_url ? (
              <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={q.image_url} alt="Question image" className="w-full max-h-40 object-contain" />
                <button
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => imageInputRef.current?.click()}
                disabled={uploading}
                className="w-full flex items-center justify-center gap-2 h-20 rounded-lg border border-dashed border-white/15 text-white/30 hover:border-white/30 hover:text-white/50 transition-colors disabled:opacity-50"
              >
                <ImageIcon className="w-4 h-4" />
                <span className="text-xs font-chakra">{uploading ? "Uploading…" : "Click to upload image"}</span>
              </button>
            )}
          </div>
          <div className="space-y-3 pt-1">
            <div
              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                q.is_double ? "bg-[#FFDB58]/8 border-[#FFDB58]/30" : "bg-white/3 border-white/8 hover:border-white/15"
              }`}
              onClick={() => update({ is_double: !q.is_double, double_type: q.is_double ? null : "wagerable" })}
            >
              <Star className={`w-4 h-4 ${q.is_double ? "text-[#FFDB58] fill-[#FFDB58]" : "text-white/20"}`} />
              <div>
                <div className="text-sm font-russo text-white uppercase tracking-wider">Double Points</div>
                <div className="text-xs text-white/40 font-chakra">Team wagers points before the question</div>
              </div>
            </div>
            {q.is_double && (
              <div className="ml-3 space-y-2.5 p-3 bg-white/3 rounded-lg border border-white/8">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="radio" checked={q.double_type === "wagerable"}
                    onChange={() => update({ double_type: "wagerable", double_max_wager: null })}
                    className="accent-[#FFDB58]" />
                  <span className="text-sm text-white/70 font-chakra">Team chooses wager (up to their score)</span>
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="radio" checked={q.double_type === "static_max"}
                      onChange={() => update({ double_type: "static_max" })}
                      className="accent-[#FFDB58]" />
                    <span className="text-sm text-white/70 font-chakra">Fixed max wager</span>
                  </label>
                  {q.double_type === "static_max" && (
                    <Input type="number" value={q.double_max_wager ?? ""}
                      onChange={(e) => update({ double_max_wager: parseInt(e.target.value) || null })}
                      placeholder="1000"
                      className="j-input h-8 w-24 text-sm font-russo text-[#FFDB58]" min={0} />
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={onClose} className="text-white/40 hover:text-white font-chakra">Cancel</Button>
            <Button onClick={() => onSave(q)} className="btn-gold h-9 px-5 rounded-lg text-sm">Save Question</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
