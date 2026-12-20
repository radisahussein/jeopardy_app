-- Once a session had used a question, team or round, the editor could no longer delete it. A deleted
-- question or team now takes its session history with it, and a session whose current round is deleted
-- falls back to the game's first round.
alter table public.question_attempts
  drop constraint question_attempts_question_id_fkey,
  add constraint question_attempts_question_id_fkey
    foreign key (question_id) references public.questions(id) on delete cascade,
  drop constraint question_attempts_picking_team_id_fkey,
  add constraint question_attempts_picking_team_id_fkey
    foreign key (picking_team_id) references public.teams(id) on delete cascade,
  drop constraint question_attempts_answering_team_id_fkey,
  add constraint question_attempts_answering_team_id_fkey
    foreign key (answering_team_id) references public.teams(id) on delete cascade;

alter table public.final_jeopardy_submissions
  drop constraint final_jeopardy_submissions_team_id_fkey,
  add constraint final_jeopardy_submissions_team_id_fkey
    foreign key (team_id) references public.teams(id) on delete cascade;

alter table public.game_sessions
  drop constraint game_sessions_current_round_id_fkey,
  add constraint game_sessions_current_round_id_fkey
    foreign key (current_round_id) references public.rounds(id) on delete set null;
