/**
 * The gold cut-corner tile and "Jeopardy Host". The tile is decoration, so it is hidden from screen readers.
 * compact keeps only the tile on phones, where the nav has no room for the name.
 */
export default function Wordmark({ size = "sm", compact = false }: { size?: "sm" | "lg"; compact?: boolean }) {
  // Plain strings, not cn(): tailwind-merge reads text-title as a colour and would drop text-fg.
  const text = size === "lg" ? "text-title" : "text-base tracking-[0.04em]";
  return (
    <span className={`flex items-center ${size === "lg" ? "gap-3" : "gap-2"}`}>
      <span aria-hidden className="corner-cut size-7 shrink-0 bg-gold" />
      <span
        className={`font-russo leading-none whitespace-nowrap text-fg uppercase ${text} ${compact ? "max-sm:sr-only" : ""}`}
      >
        Jeopardy <span className="text-gold">Host</span>
      </span>
    </span>
  );
}
