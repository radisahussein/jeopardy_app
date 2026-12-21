"use client";

import { useId, useRef, useState } from "react";
import { ImageIcon, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Question } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// The question-images bucket refuses larger files (011_question_images_owner_delete.sql).
const MAX_MB = 10;

const digits = (value: string) => value.replace(/\D/g, "").slice(0, 7);

export default function QuestionEditor({
  question: initial,
  category,
  isNew,
  onSave,
  onClose,
}: {
  question: Question;
  category: string;
  isNew: boolean;
  /** Resolves false when the write failed; the dialog then stays open with the draft. */
  onSave: (q: Question) => Promise<boolean>;
  onClose: () => void;
}) {
  const supabase = createClient();
  const id = useId();
  const [q, setQ] = useState(initial);
  const [points, setPoints] = useState(String(initial.points));
  const [cap, setCap] = useState(initial.double_max_wager ? String(initial.double_max_wager) : "");
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [tried, setTried] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const update = (fields: Partial<Question>) => setQ((prev) => ({ ...prev, ...fields }));
  const pointsError = Number(points) > 0 ? null : "Value must be more than 0.";
  const capError = q.is_double && q.double_type === "static_max" && !(Number(cap) > 0) ? "Fixed amount must be more than 0." : null;

  async function upload(file: File | undefined) {
    if (!file) return;
    setImageError(null);
    if (!file.type.startsWith("image/")) return setImageError("That file isn't an image.");
    if (file.size > MAX_MB * 1024 * 1024) return setImageError(`That file is over ${MAX_MB} MB.`);
    setUploading(true);
    const path = `${q.id}-${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("question-images").upload(path, file, { upsert: true });
    setUploading(false);
    if (error) return setImageError("Upload failed. Try again.");
    update({ image_url: supabase.storage.from("question-images").getPublicUrl(path).data.publicUrl });
  }

  async function save() {
    setTried(true);
    if (pointsError || capError || uploading || saving) return;
    setSaving(true);
    setSaveError(false);
    const ok = await onSave({
      ...q,
      points: Number(points),
      double_type: q.is_double ? (q.double_type ?? "wagerable") : null,
      double_max_wager: q.is_double && q.double_type === "static_max" ? Number(cap) : null,
    });
    setSaving(false);
    if (!ok) setSaveError(true);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void save();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{isNew ? "New clue" : "Edit clue"}</DialogTitle>
          <DialogDescription>{category}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-clue`}>Clue</Label>
            <Textarea
              id={`${id}-clue`}
              value={q.text}
              onChange={(e) => update({ text: e.target.value })}
              placeholder="This is the capital city of France."
              rows={3}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-answer`}>Answer</Label>
            <Input
              id={`${id}-answer`}
              value={q.answer}
              onChange={(e) => update({ answer: e.target.value })}
              placeholder="Paris"
              aria-describedby={`${id}-answer-hint`}
            />
            <p id={`${id}-answer-hint`} className="text-sm text-fg-3">
              Your phone shows it during the clue. The TV shows it once the clue is over.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-value`}>Value</Label>
            <MoneyInput
              id={`${id}-value`}
              value={points}
              onChange={setPoints}
              error={tried || points !== String(initial.points) ? pointsError : null}
              className="w-40"
            />
          </div>

          <div className="flex flex-col gap-2">
            <p id={`${id}-image`} className="text-sm font-semibold text-fg-2">
              Image
            </p>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              aria-labelledby={`${id}-image`}
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {q.image_url ? (
              <div className="flex flex-col gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- host-uploaded images of any size and host */}
                <img src={q.image_url} alt="Picture for this clue" className="max-h-44 w-full rounded-md bg-ink-950 object-contain" />
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" disabled={uploading} onClick={() => fileInput.current?.click()}>
                    {uploading ? "Uploading…" : "Replace image"}
                  </Button>
                  <Button variant="ghost" size="sm" disabled={uploading} onClick={() => update({ image_url: null })}>
                    Remove image
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploading}
                aria-describedby={imageError ? `${id}-image-error` : undefined}
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  void upload(e.dataTransfer.files[0]);
                }}
                className={`flex h-20 w-full items-center justify-center gap-2 rounded-md border border-dashed text-sm font-semibold transition-colors duration-150 ease-out ${
                  dragging ? "border-gold bg-ink-800 text-fg" : "border-line-strong text-fg-2 hover:border-gold hover:text-fg"
                }`}
              >
                {uploading ? (
                  <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />
                ) : (
                  <ImageIcon aria-hidden className="size-4" />
                )}
                {uploading ? "Uploading…" : `Add an image (up to ${MAX_MB} MB)`}
              </button>
            )}
            {imageError && (
              <p id={`${id}-image-error`} role="alert" className="text-sm font-semibold text-incorrect">
                {imageError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${id}-double`} className="cursor-pointer">
                  Double points
                </Label>
                <p id={`${id}-double-hint`} className="text-sm text-fg-3">
                  The team that picks it bets before seeing the clue.
                </p>
              </div>
              <Switch
                id={`${id}-double`}
                checked={q.is_double}
                aria-describedby={`${id}-double-hint`}
                onChange={(e) =>
                  update({ is_double: e.target.checked, double_type: e.target.checked ? (q.double_type ?? "wagerable") : null })
                }
              />
            </div>
            {q.is_double && (
              <fieldset className="flex flex-col gap-2 rounded-md border border-line bg-ink-900 p-3">
                <legend className="sr-only">How much the team can bet</legend>
                <label className="flex min-h-10 items-center gap-3 text-base text-fg">
                  <input
                    type="radio"
                    name={`${id}-double-type`}
                    checked={q.double_type !== "static_max"}
                    onChange={() => update({ double_type: "wagerable" })}
                    className="size-4 accent-gold"
                  />
                  Up to their current score
                </label>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <label className="flex min-h-10 items-center gap-3 text-base text-fg">
                    <input
                      type="radio"
                      name={`${id}-double-type`}
                      checked={q.double_type === "static_max"}
                      onChange={() => update({ double_type: "static_max" })}
                      className="size-4 accent-gold"
                    />
                    Up to a fixed amount
                  </label>
                  {q.double_type === "static_max" && (
                    <MoneyInput
                      aria-label="Fixed amount"
                      value={cap}
                      onChange={setCap}
                      error={tried ? capError : null}
                      className="w-32"
                    />
                  )}
                </div>
              </fieldset>
            )}
          </div>
        </div>

        <div className="mt-2 flex flex-col gap-3">
          {saveError && (
            <p role="alert" className="text-sm font-semibold text-incorrect">
              Couldn&apos;t save the clue. Your changes are still here; try again.
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={uploading} aria-busy={saving || undefined} aria-keyshortcuts="Control+Enter Meta+Enter">
              {saving ? "Saving…" : "Save clue"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A whole-dollar amount: a $ before the field, a number keypad on phones and its error under it. */
function MoneyInput({
  value,
  onChange,
  error,
  className,
  ...props
}: {
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  className?: string;
  id?: string;
  "aria-label"?: string;
}) {
  const errorId = useId();
  return (
    <div className="flex flex-col gap-1">
      <div className={`relative ${className ?? ""}`}>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-russo text-fg-3">
          $
        </span>
        <Input
          {...props}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(digits(e.target.value))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="pl-7 font-russo text-gold tabular-nums"
        />
      </div>
      {error && (
        <p id={errorId} className="text-sm font-semibold text-incorrect">
          {error}
        </p>
      )}
    </div>
  );
}
