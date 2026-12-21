import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Smartphone, Tv, Upload } from "lucide-react";
import Wordmark from "@/components/Wordmark";
import { buttonVariants } from "@/components/ui/button";
import GameDemo from "./GameDemo";
import RequestForm from "./RequestForm";
import ScoreChart from "./ScoreChart";

function Shot({ src, alt, width, height, className }: { src: string; alt: string; width: number; height: number; className?: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes="(min-width: 1024px) 40rem, 100vw"
      className={`h-auto w-full rounded-lg border border-line ${className ?? ""}`}
    />
  );
}

const section = "mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8";
const h2 = "text-balance font-russo text-2xl uppercase tracking-[0.04em] sm:text-4xl";

export default function HomePage() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Wordmark size="sm" />
        <nav className="flex items-center gap-2">
          <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
            Sign in
          </Link>
          <a href="#request" className={buttonVariants()}>
            Request an account
          </a>
        </nav>
      </header>

      <main>
        <section className={`${section} !pb-12 sm:!pb-16`}>
          <div className="mb-10 max-w-3xl">
            <h1 className="font-russo text-4xl uppercase leading-[1.05] tracking-[0.03em] sm:text-6xl">
              Run trivia night from your <span className="text-gold">phone</span>
            </h1>
            <p className="mt-5 text-lg text-fg-2 sm:text-xl">
              Build a game of categories and clues, put the board on a TV and host from your phone. The TV follows every
              tap within a moment. There are no buzzers and no player app to set up.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#request" className={buttonVariants({ size: "touch" })}>
                Request an account
                <ArrowRight aria-hidden />
              </a>
              <a href="#demo" className={buttonVariants({ variant: "secondary", size: "touch" })}>
                Try the demo
              </a>
            </div>
          </div>
          <div id="demo" className="scroll-mt-6">
            <GameDemo />
          </div>
        </section>

        <section className={section}>
          <h2 className={`${h2} max-w-2xl`}>Build the game, host it, show it</h2>
          <div className="mt-12 flex flex-col gap-16">
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <div>
                <p className="flex items-center gap-2 text-gold">
                  <Upload aria-hidden className="size-5" />
                  <span className="font-russo text-lg uppercase">Build</span>
                </p>
                <p className="mt-3 text-lg text-fg-2">
                  Write rounds, categories and clues in one editor, with an optional picture on any clue. Choose how many
                  teams play, from 2 to 8, mark double-points clues, and add a Final Jeopardy round. Or import a whole game
                  from a file.
                </p>
              </div>
              <Shot width={1440} height={900} src="/showcase/editor.webp" alt="The game editor, with one column per category and a sidebar for rounds, settings and teams" />
            </div>
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <Shot
                width={390}
                height={844}
                src="/showcase/run-panel.webp"
                alt="The host's phone showing the open clue, its answer and four teams to choose from"
                className="mx-auto max-w-xs lg:order-2"
              />
              <div>
                <p className="flex items-center gap-2 text-gold">
                  <Smartphone aria-hidden className="size-5" />
                  <span className="font-russo text-lg uppercase">Host</span>
                </p>
                <p className="mt-3 text-lg text-fg-2">
                  Pick a clue, name the team that answered and tap Correct or Wrong. A wrong answer keeps the clue open for
                  the next team. Double-points clues ask for a bet first.
                </p>
              </div>
            </div>
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <div>
                <p className="flex items-center gap-2 text-gold">
                  <Tv aria-hidden className="size-5" />
                  <span className="font-russo text-lg uppercase">Show</span>
                </p>
                <p className="mt-3 text-lg text-fg-2">
                  Open the TV link on any screen. It needs no sign-in, so a laptop or a smart TV in the room is enough. It
                  shows the board, the open clue, and each team&rsquo;s score and place.
                </p>
              </div>
              <Shot width={1920} height={1080} src="/showcase/board.webp" alt="The TV board showing a clue with a picture, and four team scores below" />
            </div>
          </div>
        </section>

        <section className={`${section} border-t border-line`}>
          <h2 className={`${h2} max-w-2xl`}>One phone, one screen, one database</h2>
          <p className="mt-4 max-w-2xl text-lg text-fg-2">
            Every tap on the host&rsquo;s phone is written to the game. The TV watches the same game and redraws, so the
            two stay in step on any Wi-Fi.
          </p>
          <figure className="mt-10">
            <svg viewBox="0 30 750 130" width="100%" role="img" aria-label="The host's phone sends each tap to the game's database, and the TV board reads it and redraws">
              <defs>
                <marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0 0L10 5L0 10z" fill="var(--color-line-strong)" />
                </marker>
              </defs>
              <g fill="var(--color-ink-850)" stroke="var(--color-line-strong)">
                <rect x="10" y="50" width="190" height="90" rx="12" />
                <rect x="280" y="50" width="190" height="90" rx="12" />
                <rect x="550" y="50" width="190" height="90" rx="12" />
              </g>
              <g textAnchor="middle" fill="var(--color-fg)" fontSize="16" fontWeight="700">
                <text x="105" y="88">Host&rsquo;s phone</text>
                <text x="375" y="88">The game</text>
                <text x="645" y="88">TV board</text>
              </g>
              <g textAnchor="middle" fill="var(--color-fg-3)" fontSize="12.5">
                <text x="105" y="110">Pick clue, tap Correct</text>
                <text x="375" y="110">Scores and board state</text>
                <text x="645" y="110">Shows the room</text>
              </g>
              <g stroke="var(--color-line-strong)" strokeWidth="2" fill="none" markerEnd="url(#flow-arrow)">
                <path d="M200 80H278" />
                <path d="M550 110H472" />
              </g>
              <g textAnchor="middle" fill="var(--color-gold)" fontSize="12.5">
                <text x="240" y="70">tap</text>
                <text x="511" y="130">watches</text>
              </g>
            </svg>
          </figure>
        </section>

        <section className={`${section} border-t border-line`}>
          <h2 className={`${h2} max-w-2xl`}>See who is winning, answer by answer</h2>
          <p className="mt-4 mb-10 max-w-2xl text-lg text-fg-2">
            When the game ends, the TV shows a podium. Afterwards you get the winner, each team&rsquo;s record and a log of
            every answer.
          </p>
          <ScoreChart />
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            <Shot width={1920} height={1080} src="/showcase/podium.webp" alt="The podium screen at the end of a game, with the winning team on the highest step" />
            <Shot width={1440} height={900} src="/showcase/stats.webp" alt="The results page for a finished game, with a per-team record and a log of answers" />
          </div>
        </section>

        <section id="request" className={`${section} scroll-mt-4 border-t border-line`}>
          <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
            <div>
              <h2 className={h2}>Want to try it?</h2>
              <p className="mt-4 text-lg text-fg-2">
                New sign-ups are closed, so each account is added by hand. Leave your name and email and you will get an
                email once your account is ready. Then you can build a game and host it yourself.
              </p>
              <p className="mt-4 text-fg-3">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-gold underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
            <div className="rounded-lg border border-line bg-ink-850 p-4 sm:p-6">
              <RequestForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-4 py-8 text-center text-sm text-fg-3">
        <p>
          Jeopardy Host is an independent tool for home trivia nights. It is not affiliated with Jeopardy!
        </p>
        <p className="mt-3">
          © {new Date().getFullYear()} Radisa Rachmadi ·{" "}
          <a className="underline hover:text-fg-2" href="mailto:radisahrachmadi@gmail.com">
            Email
          </a>{" "}
          ·{" "}
          <a className="underline hover:text-fg-2" href="https://github.com/radisahussein" rel="noopener noreferrer">
            GitHub
          </a>{" "}
          ·{" "}
          <a
            className="underline hover:text-fg-2"
            href="https://www.linkedin.com/in/radisarachmadi"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
        </p>
      </footer>
    </>
  );
}
