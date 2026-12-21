# Jeopardy Host

Build a Jeopardy-style trivia night, run it from your phone and put the live board on a TV. The TV follows every
move within a moment, with no buzzers or player app to set up.

**Live site:** https://jeopardy-app-nu.vercel.app

![The TV board showing a clue with an image, four team scores below](docs/screenshots/board.webp)

## What it does

Signed-out visitors to `/` see a homepage with a playable sample game and a request-an-account form; signed-in hosts
are sent on to `/admin/dashboard`.

- **Build games** at `/admin`: rounds, categories and clues, each with an optional image (up to 10 MB), a
  wrong-answer penalty, double-points clues, 2 to 8 teams and an optional Final Jeopardy round.
- **Import a game** from a JSON file, or start from the downloadable template.
- **Run it from a phone.** The host picks a clue, names the team that answers and taps Correct or Wrong. Wrong
  answers keep the clue open for the next team; double clues take a bet first.
- **Show it on a TV.** `/play/[sessionId]` needs no sign-in. It shows the board, the open clue, scores with
  places, and the double and Final Jeopardy screens.
- **Finish with a podium** at `/play/[sessionId]/final`, then read the results at
  `/admin/games/[gameId]/sessions/[sessionId]`: winner, per-team record and a log of every answer.

| Host's phone | Game editor |
| --- | --- |
| ![Run panel with the open clue, its answer and four teams to choose from](docs/screenshots/run-panel.webp) | ![Editor with one column per category and a sidebar for rounds, settings and teams](docs/screenshots/editor.webp) |

## How a live game flows

The host's phone is the only controller. Every tap writes to the session row in the database. The TV subscribes
to that row and redraws.

```
 Phone (/admin/games/…/run/…)             Supabase                    TV (/play/…)
 ────────────────────────────             ────────                    ───────────
 pick a clue            ── update board_state ──▶  game_sessions ──┐
 name the answering team                                           │ Realtime: "row changed"
 Correct / Wrong        ── rpc update_score_and_log_attempt ─▶     │
                           (score + attempt in one transaction)    ▼
                                                           rpc board()  ◀── TV reads the board again
```

1. **Pick.** The host taps a clue on the phone. The TV opens the clue out of its tile. A double-points clue first
   shows "Double points" while the host names the team that picked it and enters its bet.
2. **Answer.** The host names who answers and taps **Correct** or **Wrong**. A correct answer adds the clue's
   value, or the bet, and closes the clue. A wrong one takes the value off when the game has the penalty on, and
   leaves the clue open for another team. **No one got it** shows the answer and changes no score.
3. **Final Jeopardy.** The TV shows only the category while the host enters each team's bet, then the clue. The
   host judges each team, and can change a verdict until the game ends. The TV reveals bets and verdicts as the
   host marks them.
4. **End.** The TV moves to the podium.

<img src="docs/screenshots/double.webp" alt="TV screen announcing double points while the picking team places a bet" width="49%"> <img src="docs/screenshots/podium.webp" alt="Podium with the top three teams and the fourth below" width="49%">

## Stack

Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS 4 with Base UI primitives, Framer Motion for the
board animations, and Supabase (Postgres, Auth, Realtime, Storage) through `@supabase/ssr`.

### Architecture

```
app/
  login/                      email and password sign-in
  admin/(console)/            dashboard, game editor, new game, session results
  admin/games/…/run/…         the host's run panel (phone)
  play/[sessionId]/           the public TV board and, under /final, the podium
components/{admin,board,leaderboard,ui}
lib/                          game rules (game-utils.ts), JSON import check, Supabase clients, types
proxy.ts                      sends signed-out visitors from /admin to /login
supabase/migrations/          schema, row-level security and database functions
```

**Data model.** A `games` row (title, penalty, Final Jeopardy settings and the Final Jeopardy clue as JSON) owns
`rounds` → `categories` → `questions`, plus its `teams`. Playing a game creates a `game_sessions` row, one
`session_teams` row per team with its score, and a `question_attempts` row per judged answer.
`final_jeopardy_submissions` holds each team's final bet and verdict. Everything a screen needs to draw lives in
the session's `board_state` JSON: which screen is showing, the open clue and its phase, the clues already
played, and one-off animation events.

**Realtime flow.** `game_sessions` and `session_teams` are in the `supabase_realtime` publication. The phone
subscribes to both too, so a second host device stays in step and a phone that slept catches up. The TV subscribes only to signal "something
changed" and then reads `rpc("board")`, because a changed row cannot carry the clue text the host just opened.
It reads again on every reconnect, so a TV that went offline catches up, and shows "Reconnecting…" meanwhile.

**Security.**
- Row-level security limits every table to the host who owns the game.
- The TV is anonymous and never reads `questions`. `board()` is a `security definer` function that returns one
  session's board with only what is on screen now: tiles carry points but not answers, and nothing marks a double.
- Score changes (`update_score_and_log_attempt`), Final Jeopardy verdicts (`judge_final_jeopardy`) and imports
  (`import_game`) are functions that run as the caller, in one transaction each, so row-level security still
  applies and a repeated tap cannot score twice.
- Only the uploader can delete a question image; the bucket takes images up to 10 MB.

## Run it locally

Needs Node.js 20.9 or later and Docker. The database, sign-in, Realtime and image storage run in a local
Supabase stack (Supabase CLI 3.5.0 through `npx`, so nothing else to install).

```bash
npm ci
npm run db:start            # starts the stack, applies supabase/migrations, loads supabase/seed.sql
cp .env.example .env.local  # points the app at the local stack
npm run dev                 # http://localhost:3000
```

Sign in at `/login` as `host@example.com` with the password `jeopardy-demo`. That account exists only in the
local seed, with two games built from `public/jeopardy-template.json`: *Demo Trivia Night* (two rounds, Final
Jeopardy, penalty on, four teams) and *Lunchtime Quickfire* (one round, no penalty, three teams).

To try a live game, open a game, choose **Launch game**, then follow the two steps in the dialog: open the board link on a second screen
and the run link on your phone (or a narrow window).

`npm run db:reset` rebuilds the database from the migrations and the seed; `npm run db:stop` stops the stack.
The stack's API listens on port 54421 and Postgres on 54422, so it can run beside another local Supabase project.

### Using a hosted Supabase project

Put the project's URL and anon key in `.env.local` (they are inlined at build time, so build after setting them),
then apply every file in `supabase/migrations/` in order, for example with `supabase db push`. The app expects
all of them: `007` builds the public board the TV reads, `008` and `013` judge Final Jeopardy, `009` runs
imports, `012` adds the bets on the TV, and `015` stores the account requests the homepage form collects. Read the requests in the table `account_requests` and add each person as a user in the Supabase dashboard. To
turn on the Cloudflare Turnstile bot check on that form, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and
`TURNSTILE_SECRET_KEY`; without them only a hidden trap field guards it. Never load `supabase/seed.sql` there; it creates a demo account with a
known password.

## JSON import format

**Import JSON** in the editor adds the file's rounds to the current game (files up to 5 MB). Import is all or
nothing. `public/jeopardy-template.json` is a full example, also offered as **Download template**.

```json
{
  "rounds": [
    {
      "name": "Round 1",
      "categories": [
        {
          "name": "Geography",
          "questions": [
            { "text": "This is the capital city of France.", "answer": "Paris", "points": 100 },
            {
              "text": "Despite being Australia's largest city, this is NOT its capital.",
              "answer": "Canberra",
              "points": 500,
              "is_double": true,
              "double_type": "wagerable"
            }
          ]
        }
      ]
    }
  ],
  "final_jeopardy": { "category": "Movies", "text": "…", "answer": "…" }
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `rounds[].name`, `categories[].name` | yes | Non-empty text |
| `questions[].text`, `points` | yes | `points` is a whole number, 0 or more |
| `questions[].answer` | no | Defaults to empty |
| `is_double` | no | Marks a double-points clue |
| `double_type` | no | `wagerable`: bet up to the team's score (at least $5). `static_max`: bet up to `double_max_wager` |
| `final_jeopardy` | no | `category`, `text` and `answer`, all non-empty; the editor's Final Jeopardy toggle still decides whether it runs |

## Scripts and tests

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js development server, production build and server |
| `npm run lint` | ESLint |
| `npm test` | Node's test runner over `lib/rules.test.ts`: scoring, wager limits, standings and import validation. Needs Node.js 22.18 or later, which runs TypeScript directly |
| `npm run db:start` / `db:reset` / `db:stop` | Local Supabase stack: start, rebuild from migrations and seed, stop |

Type-check with `npx tsc --noEmit`.

## More

[`prd.md`](prd.md) states the intended behaviour: the question, double and Final Jeopardy flows, scoring and
the design tokens. Known limits: no buzzers or player devices (the host judges who answered first), no sound,
and no support for running several sessions of one game at once.
