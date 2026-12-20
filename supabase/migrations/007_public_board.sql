-- The board at /play/[sessionId] needs no sign-in, but anon could read every question with its answer
-- and could not read the game at all, so a signed-out TV got a 404. board() returns one session's board
-- with only what the screen shows now. It runs as its owner to read the game, and anon loses direct
-- access to questions.
create function public.board(p_session_id uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'title', g.title,
    'session', to_jsonb(s),
    'teams', (
      select coalesce(jsonb_agg(to_jsonb(st) || jsonb_build_object('team', to_jsonb(t)) order by t."order"), '[]')
      from public.session_teams st
      join public.teams t on t.id = st.team_id
      where st.session_id = s.id
    ),
    -- Tiles carry only their points, so the board does not reveal answers or where the doubles are.
    'rounds', (
      select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'categories', (
        select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'questions', (
          select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'points', q.points) order by q."order"), '[]')
          from public.questions q
          where q.category_id = c.id
        )) order by c."order"), '[]')
        from public.categories c
        where c.round_id = r.id
      )) order by r."order"), '[]')
      from public.rounds r
      where r.game_id = g.id
    ),
    -- The open question: its text and image once shown (a double stays hidden while its team wagers),
    -- its answer once resolved or skipped. The join keeps it to this game's questions.
    'question', (
      select jsonb_build_object(
        'id', q.id,
        'points', q.points,
        'is_double', q.is_double,
        'text', case when b.phase in ('showing', 'judging', 'resolved', 'skipped') then q.text end,
        'image_url', case when b.phase in ('showing', 'judging', 'resolved', 'skipped') then q.image_url end,
        'answer', case when b.phase in ('resolved', 'skipped') then q.answer end
      )
      from public.questions q
      join public.categories c on c.id = q.category_id
      join public.rounds r on r.id = c.round_id
      where q.id = b.question_id::uuid and r.game_id = g.id
    ),
    'final', case when b.screen in ('final_wager', 'final_question', 'final_reveal') then jsonb_build_object(
      'category', g.final_jeopardy_question->>'category',
      'text', case when b.screen <> 'final_wager' then g.final_jeopardy_question->>'text' end,
      'answer', case when b.screen = 'final_reveal' then g.final_jeopardy_question->>'answer' end
    ) end
  )
  from public.game_sessions s
  join public.games g on g.id = s.game_id
  cross join lateral (
    select
      s.board_state->>'screen' as screen,
      s.board_state->'active_question'->>'phase' as phase,
      s.board_state->'active_question'->>'question_id' as question_id
  ) b
  where s.id = p_session_id;
$$;

grant execute on function public.board(uuid) to anon, authenticated;

drop policy "Public can read questions" on public.questions;
