import Wordmark from "@/components/Wordmark";

// Shown on the TV, where nobody is signed in to the host's pages, so it offers no links into them.
export default function BoardNotFound() {
  return (
    <main className="tv fixed inset-0 flex flex-col items-center justify-center gap-4 bg-ink-950 p-8 text-center">
      <div className="mb-6">
        <Wordmark size="tv" />
      </div>
      <h1 className="font-russo text-u-3 leading-tight tracking-[0.02em] text-balance text-fg uppercase">
        This board isn&apos;t available
      </h1>
      <p className="max-w-[48ch] text-u-1.5 leading-snug font-semibold text-balance text-fg-2">
        Check the link on the host&apos;s phone, or ask the host to start the game again.
      </p>
    </main>
  );
}
