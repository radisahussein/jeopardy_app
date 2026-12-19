-- 004's update_score_and_log_attempt ran as its owner (security definer) and anon could execute it, so
-- anyone holding the public anon key could change any session's scores. It now runs as the caller, so
-- the host's own row-level security policies decide; it fails when the team is not in the session
-- instead of logging an attempt with no score change, and returns the new score.
drop function public.update_score_and_log_attempt(uuid, uuid, uuid, uuid, boolean, int, int);

create function public.update_score_and_log_attempt(
  p_session_id uuid,
  p_question_id uuid,
  p_picking_team_id uuid,
  p_answering_team_id uuid,
  p_is_correct boolean,
  p_points_delta int,
  p_wager_amount int default null
) returns int
language plpgsql
set search_path = ''
as $$
declare
  v_score int;
begin
  insert into public.question_attempts (
    session_id, question_id, picking_team_id, answering_team_id,
    is_correct, points_delta, wager_amount
  ) values (
    p_session_id, p_question_id, p_picking_team_id, p_answering_team_id,
    p_is_correct, p_points_delta, p_wager_amount
  );

  update public.session_teams
  set score = score + p_points_delta
  where session_id = p_session_id and team_id = p_answering_team_id
  returning score into v_score;

  if not found then
    raise exception 'Team % is not playing in session %', p_answering_team_id, p_session_id;
  end if;

  return v_score;
end;
$$;

-- Supabase's default privileges let anon execute every new function in public.
revoke execute on function public.update_score_and_log_attempt(uuid, uuid, uuid, uuid, boolean, int, int)
  from public, anon;
