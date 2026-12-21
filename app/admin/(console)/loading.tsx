/** Static on purpose: a placeholder that pulses would be the only thing in admin that loops. */
export default function Loading() {
  return (
    <div role="status" className="mx-auto flex max-w-6xl flex-col gap-8">
      <span className="sr-only">Loading…</span>
      <div aria-hidden className="flex flex-col gap-2">
        <div className="h-[34px] w-48 rounded-md bg-ink-850" />
        <div className="h-6 w-72 max-w-full rounded-md bg-ink-850" />
      </div>
      <div aria-hidden className="flex flex-col gap-4">
        <div className="h-32 rounded-lg border border-line bg-card" />
        <div className="h-32 rounded-lg border border-line bg-card" />
      </div>
    </div>
  );
}
