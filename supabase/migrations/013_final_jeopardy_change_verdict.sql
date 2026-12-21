-- A host who taps the wrong verdict in Final Jeopardy could not take it back: judge_final_jeopardy() refused a
-- team it had judged once. It now accepts a changed verdict and moves the score by the difference, twice the
-- wager, while the same verdict again changes nothing, so a repeated tap still cannot score a team twice.
-- The signature is unchanged, so an app that judges each team once works the same before and after.

create or replace function public.judge_final_jeopardy(p_session_id uuid, p_team_id uuid, p_is_correct boolean)
returns int
language plpgsql
set search_path = ''
as $$
declare
  v_wager int;
  v_was boolean;
  v_delta int;
  v_score int;
begin
  -- The row lock makes two devices judging the same team at once apply one after the other.
  select wager_amount, is_correct into v_wager, v_was
  from public.final_jeopardy_submissions
  where session_id = p_session_id and team_id = p_team_id
  for update;

  if not found then
    raise exception 'This team has no Final Jeopardy wager to judge';
  end if;

  v_delta := case when p_is_correct then v_wager else -v_wager end
           - case when v_was is null then 0 when v_was then v_wager else -v_wager end;

  update public.final_jeopardy_submissions
  set is_correct = p_is_correct
  where session_id = p_session_id and team_id = p_team_id;

  update public.session_teams
  set score = score + v_delta
  where session_id = p_session_id and team_id = p_team_id
  returning score into v_score;

  if not found then
    raise exception 'Team % is not playing in session %', p_team_id, p_session_id;
  end if;

  return v_score;
end;
$$;

revoke execute on function public.judge_final_jeopardy(uuid, uuid, boolean) from public, anon;
