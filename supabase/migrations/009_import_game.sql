-- The JSON import inserted rounds, categories and questions in many requests, so a failure halfway left
-- part of the file in the game. import_game() appends the whole file in one transaction. It runs as the
-- caller, so row-level security keeps it to the host's own games.
create function public.import_game(p_game_id uuid, p_data jsonb) returns void
language plpgsql
set search_path = ''
as $$
declare
  v_round record;
  v_category record;
  v_round_id uuid;
  v_category_id uuid;
  v_round_count int := (select count(*) from public.rounds where game_id = p_game_id);
begin
  for v_round in select value, ordinality from jsonb_array_elements(p_data->'rounds') with ordinality loop
    insert into public.rounds (game_id, name, "order")
    values (p_game_id, v_round.value->>'name', v_round_count + v_round.ordinality - 1)
    returning id into v_round_id;

    for v_category in select value, ordinality from jsonb_array_elements(v_round.value->'categories') with ordinality loop
      insert into public.categories (round_id, name, "order")
      values (v_round_id, v_category.value->>'name', v_category.ordinality - 1)
      returning id into v_category_id;

      insert into public.questions (category_id, text, answer, points, "order", is_double, double_type, double_max_wager)
      select v_category_id, q.text, coalesce(q.answer, ''), q.points, e.ordinality - 1, coalesce(q.is_double, false),
        case when q.is_double then coalesce(q.double_type, 'wagerable') end,
        case when q.is_double and q.double_type = 'static_max' then q.double_max_wager end
      from jsonb_array_elements(v_category.value->'questions') with ordinality as e(value, ordinality),
        jsonb_to_record(e.value) as q(text text, answer text, points int, is_double boolean, double_type text, double_max_wager int);
    end loop;
  end loop;

  if jsonb_typeof(p_data->'final_jeopardy') = 'object' then
    update public.games set final_jeopardy_question = p_data->'final_jeopardy' where id = p_game_id;
  end if;
end;
$$;

revoke execute on function public.import_game(uuid, jsonb) from public, anon;
