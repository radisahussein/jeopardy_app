-- The board could not show bets: a double's cap and the Final Jeopardy results lived only on the host's phone.
-- board() now also returns
--   question.max_wager: a capped double's cap, so the TV can say how much the team may bet. A double without a
--     cap allows up to the team's score, which the board works out once it knows the team.
--   final.results: during the reveal, each team's verdict, and its bet once judged, so bets stay hidden until
--     the host marks that team's answer.
-- Everything else is unchanged from 007_public_board.sql.
create or replace function public.board(p_session_id uuid) returns jsonb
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
        'max_wager', case when q.is_double and q.double_type = 'static_max' and q.double_max_wager > 0 then q.double_max_wager end,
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
      'answer', case when b.screen = 'final_reveal' then g.final_jeopardy_question->>'answer' end,
      'results', case when b.screen = 'final_reveal' then (
        select coalesce(jsonb_agg(jsonb_build_object(
          'team_id', f.team_id,
          'wager', case when f.is_correct is not null then f.wager_amount end,
          'is_correct', f.is_correct
        )), '[]')
        from public.final_jeopardy_submissions f
        where f.session_id = s.id
      ) end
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
