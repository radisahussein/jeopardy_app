"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A name shown as a heading with a visible Rename button. Enter or leaving the field saves; Escape, or an
 * empty name, keeps the old one.
 */
export default function EditableName({
  value,
  renameLabel,
  fieldLabel,
  onSave,
  as: Heading = "h2",
  className,
  buttonClassName,
  compact,
}: {
  value: string;
  /** The Rename button's name for screen readers, such as "Rename category Geography". */
  renameLabel: string;
  /** The field's name while renaming, such as "Category name". */
  fieldLabel: string;
  onSave: (name: string) => void;
  as?: "h1" | "h2" | "h3";
  className?: string;
  buttonClassName?: string;
  /** Icon-only Rename button, for tight spots such as a category header. */
  compact?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  // Enter and Escape both end by blurring the field, so the name saves from one place, once.
  const cancelled = useRef(false);
  // After a keyboard finish, focus returns to the Rename button instead of the top of the page.
  const refocus = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (draft === null && refocus.current) {
      refocus.current = false;
      button.current?.focus();
    }
  }, [draft]);

  function finish() {
    const name = cancelled.current ? "" : draft?.trim();
    cancelled.current = false;
    setDraft(null);
    if (name && name !== value) onSave(name);
  }

  if (draft !== null) {
    return (
      <Input
        autoFocus
        aria-label={fieldLabel}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === "Escape") cancelled.current = true;
          if (e.key === "Enter" || e.key === "Escape") {
            // Without this the same Enter press also clicks the Rename button that takes the field's place.
            e.preventDefault();
            refocus.current = true;
            e.currentTarget.blur();
          }
        }}
        className="h-10 min-w-0 flex-1"
      />
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      {/* A plain string, not cn(): tailwind-merge reads text-title as a colour and would drop it beside text-fg. */}
      <Heading className={`min-w-0 ${className ?? ""}`}>{value}</Heading>
      <Button
        ref={button}
        variant="ghost"
        size={compact ? "icon" : "sm"}
        aria-label={renameLabel}
        onClick={() => setDraft(value)}
        className={cn(compact ? "size-8 shrink-0 pointer-coarse:size-10" : "shrink-0", buttonClassName)}
      >
        <Pencil aria-hidden />
        {!compact && "Rename"}
      </Button>
    </div>
  );
}
