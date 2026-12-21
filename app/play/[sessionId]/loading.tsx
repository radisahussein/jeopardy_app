import Wordmark from "@/components/Wordmark";

export default function BoardLoading() {
  return (
    <main className="tv fixed inset-0 flex flex-col items-center justify-center gap-10 bg-ink-950 p-8">
      <Wordmark size="tv" />
      <p role="status" className="text-u-1.5 font-semibold text-fg-2">
        Connecting to the game…
      </p>
    </main>
  );
}
