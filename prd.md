# Jeopardy Host — Product requirements

## Purpose
Trivia-night hosting tool. The host builds games, runs live sessions from a phone or tablet, and the players watch the board on a TV or projector. Scores tally automatically. The end screen is a podium worth a photo.

---

## Users

| Role | Device | Access |
|------|--------|--------|
| Admin / Host | Phone or tablet | `/admin/*` (auth required) |
| Players | TV / projector screen | `/play/[sessionId]` (public) |

---

## Core Requirements

### Game Creation
- Host creates a game with a title and settings (wrong-answer penalty, Final Jeopardy toggle)
- Adds teams (name + color, min 2 max 8)
- Builds rounds → categories → questions inline
- Supports JSON import for bulk game setup (all or nothing, files up to 5 MB)

### Question Structure
- Questions have: text, answer, points, an optional image (up to 10 MB) and optional double status
- Double types: `wagerable` (bet up to the team's score, at least $5) or `static_max` (bet up to a cap the host sets)
- Final Jeopardy is stored on the game (`final_jeopardy_question`: category, text, answer), not as a question row

### Live Session
- Launching a game creates a session and two links: the run link (host's phone) and the board link (TV)
- Board state lives in `game_sessions.board_state`; the TV hears changes through Supabase Realtime and reads the board again, and reads again after a reconnect
- The host's phone controls everything; the board screen is a read-only display

### Question Flow
1. Host selects a clue → board shows the clue (and its image)
2. Any team can buzz in and attempt; the host names who answers
3. Host judges: Correct (award points, close the clue) or Wrong (deduct if penalty on, clue stays open for the next team)
4. Host can skip ("No one got it": show the answer, no points awarded) or cancel (the clue stays unplayed)
5. A team can attempt again after a wrong answer

### Scoring
- Correct: `+question.points` (or `+wager` for doubles)
- Wrong + penalty on: `-question.points` (or `-wager` for doubles)
- Wrong + penalty off: no change
- Skip: no change
- Scores sorted descending on board at all times

### Double Points Flow
1. Host selects a double clue → board shows the Double Points screen
2. Host names the team that picked it (board shows that team), then enters its wager → board shows the bet
3. Clue revealed, judged, score updated by the wager

### Final Jeopardy Flow
1. Host starts Final Jeopardy → board shows the category only
2. Host enters each team's wager (0 to its score; a team at or below 0 bets 0)
3. Host advances → board shows the clue
4. Teams answer off-screen; host judges each team and can change a verdict until the game ends. Each wager moves the score once, however many times a verdict is tapped
5. Board reveals the answer, with each team's bet and verdict as it is judged → host ends the game → podium

### Player Board Display
- Full-screen dark blue board (Jeopardy aesthetic); the TV needs no sign-in and shows "Reconnecting…" while offline
- Category headers top, point tiles in grid
- Revealed questions greyed out
- Active clue opens out of its tile and closes back into it
- Final podium at `/play/[sessionId]/final`: blocks rise third to first, then one pass of confetti; reduced motion keeps only fades
- Score bar centered at bottom, sorted high→low
- Leader highlighted with a gold ring and trophy; every card shows its place, ties share one
- No double indicator visible to players (surprise preserved)

### Animations
- Wrong answer: the stage tints red and a WRONG band holds for 1.8s
- Score drain: the amount flies from the stage to that team's own score card
- Score card flash: green (gain) / red (loss) on change
- All animation events driven by unique IDs in board_state (no extra DB round-trips)

### JSON Import Format
```json
{
  "rounds": [
    {
      "name": "Round 1",
      "categories": [
        {
          "name": "Category Name",
          "questions": [
            {
              "text": "Question text",
              "answer": "Answer",
              "points": 200,
              "is_double": true,
              "double_type": "wagerable"
            }
          ]
        }
      ]
    }
  ],
  "final_jeopardy": {
    "category": "Category Name",
    "text": "Question text",
    "answer": "Answer"
  }
}
```

---

## Out of Scope (Not Built)
- Real-time buzzers / team-facing app (the host judges who answered first)
- Audio effects
- Custom point values beyond what admin sets
- Multiple concurrent sessions per game

---

## Stats
`/admin/games/[gameId]/sessions/[sessionId]`: winner, clues played, answers judged, correct and wrong, a team table (rank, score, correct, wrong, Final Jeopardy bet and result) and the full answer log. The dashboard lists every finished session.

---

## Design Tokens

The full set, with every surface and text step, lives in `app/globals.css`.

| Token | Value |
|-------|-------|
| Stage and page | ink `#060A26` / `#0B1036` |
| Cards and controls | ink `#111850` / `#18215F` |
| Accent gold, the only accent (money or live) | `#FFDB58` |
| Correct | `#4ADE80` text, `#17804A` fill |
| Incorrect | `#FF6B93` text, `#E0115F` fill |
| Font (display, uppercase) | Russo One |
| Font (UI) | Chakra Petch |

---

## Non-Functional Requirements
- Mobile-responsive admin run panel (host on phone)
- Board readable at TV distance (large fonts, high contrast)
- Realtime updates reach the board within a moment, with a catch-up read after any disconnect
- No auth required for the board URL; it never exposes answers or which clues are doubles
- Row-level security keeps every game, session and score to its host
