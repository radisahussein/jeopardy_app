# Jeopardy App — Progress Log

## Stack
Next.js 16 App Router · Supabase (Realtime via postgres_changes) · Framer Motion · TypeScript · Tailwind

---

## Completed Features

### Core Game Flow
- [x] Auth (Supabase email/password, middleware guard on `/admin`)
- [x] Game CRUD — create, edit, delete
- [x] Round / Category / Question editor: rounds, settings and teams in a sidebar, one column per category as on the TV; on a phone the sidebar sits above the board and each category takes a row
- [x] Rename and delete controls are labelled and always visible on touch screens; deleting a round or category asks first with its clue count; a deleted clue can be undone for 5 s before the delete is sent
- [x] One save line in the editor header (Saving, Saved, or Couldn't save with Retry) instead of toasts
- [x] Clue dialog: clue, answer, value, image (drag and drop, up to 10 MB), double points; Ctrl/Cmd+Enter saves; a new clue is stored only once saved
- [x] Team management (name + eight colour presets, 2 to 8 teams)
- [x] Session creation → launch dialog with the Board URL (for the TV) and Run URL (for the host's phone), each with Copy link
- [x] Board updates via Supabase Realtime (postgres_changes on `game_sessions` + `session_teams`)

### Question Flow
- [x] Run panel built for one hand on a phone: scores, the round's clue grid and a sticky action bar; played clues say so
- [x] Board transitions: `board → question → resolved`
- [x] Multi-attempt answering — any team can buzz in, wrong answers stay open
- [x] `attempts[]` array tracks per-team guess history in board_state
- [x] Admin controls: who guessed, attempt count per question
- [x] Skip question — shows answer, no points, no verdict
- [x] Wrong answer penalty toggle (deducts points or no-op)

### Animations
- [x] Wrong answer — the stage tints and a WRONG band holds for 1.8s, then the clue returns
- [x] Score drain animation — the amount flies from the foot of the stage to that team's own score card
- [x] Score flash on ScoreCard — green (up) / red (down) tint and the signed amount, then the card moves to its new place
- [x] End-of-game podium (`/play/[sessionId]/final`) — blocks rise third to first, then one pass of confetti
- [x] Reduced motion keeps only fades (no flight, wipes or confetti)
- [x] Events driven by unique `last_incorrect_event` + `score_delta_event` IDs in board_state

### Double Points
- [x] `is_double` flag on questions
- [x] Types: `wagerable` (team chooses wager) / `static_max` (capped wager)
- [x] Wager flow: admin names the team that picked the clue (the board shows it) → enters the wager → board shows wager screen → judged
- [x] Star indicator hidden from player board (surprise element preserved)

### Final Jeopardy
- [x] `final_jeopardy_enabled` toggle on game settings
- [x] `final_jeopardy_question` JSONB column on `games` table
- [x] Admin editor: Category / Question text / Answer fields under the Final round entry in the editor's round list
- [x] JSON import supports `final_jeopardy` field at root level
- [x] Board screens: `final_wager` → `final_question` → `final_reveal`
- [x] Reveal shows each team's bet and verdict as the host judges it (needs migration `012_board_bets.sql`)
- [x] Admin run panel steps through bets, clue and judging; a verdict can be changed until the game ends (needs migration `013_final_jeopardy_change_verdict.sql`)
- [x] Final wager state hydrated from DB on page load/refresh (survives admin reconnect)

### Score Display (Player Board)
- [x] Centered score bar at bottom of board
- [x] Sorted highest → lowest score
- [x] Leader card: gold ring, trophy and a larger score; a tie for the top score has no leader
- [x] Every card shows its place (`1st`, `2nd`); tied teams share a place
- [x] Score delta animation wired

### JSON Import
- [x] Full game import from JSON (rounds → categories → questions)
- [x] Batched DB inserts (categories per round, questions per category) — 60%+ fewer roundtrips
- [x] File size guard (5 MB max)
- [x] Supports `is_double`, `double_type` per question
- [x] Supports `final_jeopardy` block at root
- [x] Template at `public/jeopardy-template.json`

### Session Stats (`/admin/games/[id]/sessions/[sessionId]`)
- [x] Winner first, then clues played, answers judged, correct and wrong
- [x] Team table: rank, score, correct, wrong, Final Jeopardy bet and result
- [x] Full question log: wrapping clue text, signed points, a header row that stays in view
- [x] Past games list, so every finished game stays reachable

---

## Code Quality & Fixes Applied

### Security
- [x] Session-game ownership cross-validated in RunPage (`.eq("game_id", gameId)` added)
- [x] Score update + attempt log are atomic via `update_score_and_log_attempt` DB function (migration `004_atomic_score.sql`)

### Performance
- [x] Realtime replaces polling (`supabase.channel()` with `postgres_changes`)
- [x] FK indexes on all foreign key columns (migration `003_indexes.sql`)
- [x] JSON import uses batch inserts instead of N+1 sequential calls

### DRY / Maintainability
- [x] `SessionTeamWithTeam` type centralized in `lib/types.ts` (was duplicated 5×)
- [x] `findQuestion()` in `lib/game-utils.ts` (was duplicated in RunPanel + JeopardyBoard)
- [x] `sortGame()` in `lib/game-utils.ts` (was duplicated across 4 pages)
- [x] No-op `export const dynamic = "force-dynamic"` removed from client components

### Correctness
- [x] Dashboard status and actions come from sessions: Live and Resume while one runs, Results for the latest finished one
- [x] Wager button validation matches actual min ($5), not just `> 0`

---

## DB Migrations Applied
| File | Status |
|------|--------|
| `supabase/migrations/001_initial.sql` | Applied |
| `supabase/migrations/002_final_jeopardy_question.sql` | **Pending user action** |
| `supabase/migrations/003_indexes.sql` | **Pending user action** |
| `supabase/migrations/004_atomic_score.sql` | **Pending user action** |

---

## Pending / Known Gaps

- [ ] Run migrations `002`, `003`, `004` in Supabase SQL Editor (user action required)
