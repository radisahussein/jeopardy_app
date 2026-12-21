/**
 * The gold cut-corner tile and "Jeopardy Host". The tile is decoration, so it is hidden from screen readers.
 * compact keeps only the tile on phones, where the nav has no room for the name. tv sizes it in TV units.
 */
export default function Wordmark({ size = "sm", compact = false }: { size?: "sm" | "lg" | "tv"; compact?: boolean }) {
  // Plain strings, not cn(): tailwind-merge reads text-title as a colour and would drop text-fg.
  const text = { sm: "text-base tracking-[0.04em]", lg: "text-title", tv: "text-u-1.75 tracking-[0.04em]" }[size];
  return (
    <span className={`flex items-center ${size === "sm" ? "gap-2" : "gap-3"}`}>
      {/* The cut follows the spacing scale: 6px on a 28px tile, and in proportion on a TV. */}
      <span aria-hidden className="corner-cut size-7 shrink-0 bg-gold [--cut:calc(var(--spacing)*1.5)]" />
      <span
        className={`font-russo leading-none whitespace-nowrap text-fg uppercase ${text} ${compact ? "max-sm:sr-only" : ""}`}
      >
        Jeopardy <span className="text-gold">Host</span>
      </span>
    </span>
  );
}
