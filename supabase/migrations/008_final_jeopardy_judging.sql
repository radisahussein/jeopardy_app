-- The run panel judged Final Jeopardy by writing a score it had computed itself, so a second press added
-- the wager again and a verdict was never saved. judge_final_jeopardy() records one verdict per team and
-- moves the score by the stored wager in the same transaction. It runs as the caller, so only the
-- session's host passes row-level security.

-- not valid: rows stored before this check are left alone, so the migration applies wherever they exist.
alter table public.final_jeopardy_submissions
  add constraint final_jeopardy_wager_not_negative check (wager_amount >= 0) not valid;

create function public.judge_final_jeopardy(p_session_id uuid, p_team_id uuid, p_is_correct boolean)
returns int
language plpgsql
set search_path = ''
as $$
declare
  v_wager int;
  v_score int;
begin
  update public.final_jeopardy_submissions
  set is_correct = p_is_correct
  where session_id = p_session_id and team_id = p_team_id and is_correct is null
  returning wager_amount into v_wager;

  if not found then
    raise exception 'This team has no Final Jeopardy wager left to judge';
  end if;

  update public.session_teams
  set score = score + case when p_is_correct then v_wager else -v_wager end
  where session_id = p_session_id and team_id = p_team_id
  returning score into v_score;

  if not found then
    raise exception 'Team % is not playing in session %', p_team_id, p_session_id;
  end if;

  return v_score;
end;
$$;

revoke execute on function public.judge_final_jeopardy(uuid, uuid, boolean) from public, anon;
