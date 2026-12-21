-- games.status was never set past 'draft': a game's progress lives on its game_sessions rows. Final Jeopardy lives
-- on games.final_jeopardy_question, so questions.is_final_jeopardy was always false. Apply this only once the
-- deployed app has stopped sending is_final_jeopardy, because an insert that names a dropped column fails.

alter table public.games drop column status;
alter table public.questions drop column is_final_jeopardy;
