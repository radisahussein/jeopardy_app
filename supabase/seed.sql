-- Demo data for the local stack only; `npx supabase@3.5.0 db reset` loads it. Never run it on a hosted project.
--
-- Demo host: host@example.com, password jeopardy-demo
-- Games: "Demo Trivia Night" (both template rounds, Final Jeopardy, wrong-answer penalty, four teams)
--        "Lunchtime Quickfire" (first template round, no penalty, three teams)
-- Rounds, categories and questions get stable ids, uuid v5 of the game id and their place ("r1/c2/q3").

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'host@example.com',
  extensions.crypt('jeopardy-demo', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
  -- GoTrue reads these token columns as strings and fails sign-in on null.
  '', '', '', ''
);

insert into auth.identities (user_id, provider_id, provider, identity_data, created_at, updated_at)
select id, id::text, 'email', jsonb_build_object('sub', id, 'email', email, 'email_verified', true), now(), now()
from auth.users where email = 'host@example.com';

-- Copy of public/jeopardy-template.json; keep the two in step.
create temp table template as select $template$
{"rounds": [
  {"name": "Round 1", "categories": [
    {"name": "Geography", "questions": [
      {"text": "This is the capital city of France.", "answer": "Paris", "points": 100},
      {"text": "This river is the longest in the world.", "answer": "The Nile", "points": 200},
      {"text": "This is the smallest country in the world by area.", "answer": "Vatican City", "points": 300},
      {"text": "This is the only continent that spans all four hemispheres.", "answer": "Africa", "points": 400},
      {"text": "Despite being Australia's largest city, this is NOT the capital of Australia — which city actually is?", "answer": "Canberra", "points": 500, "is_double": true, "double_type": "wagerable"}
    ]},
    {"name": "Science", "questions": [
      {"text": "This planet is known as the Red Planet.", "answer": "Mars", "points": 100},
      {"text": "The chemical symbol for water.", "answer": "H₂O", "points": 200},
      {"text": "Plants absorb this gas from the atmosphere during photosynthesis.", "answer": "Carbon dioxide (CO₂)", "points": 300, "is_double": true, "double_type": "wagerable"},
      {"text": "The number of bones in the adult human body.", "answer": "206", "points": 400},
      {"text": "This is the only planet in our solar system not named after a Roman or Greek god.", "answer": "Earth", "points": 500}
    ]},
    {"name": "History", "questions": [
      {"text": "This person was the first President of the United States.", "answer": "George Washington", "points": 100},
      {"text": "World War II ended in this year.", "answer": "1945", "points": 200},
      {"text": "The Magna Carta was signed in this year.", "answer": "1215", "points": 300},
      {"text": "This ancient wonder stood at the entrance to the harbor of Rhodes.", "answer": "The Colossus of Rhodes", "points": 400},
      {"text": "This scientist was the first woman to win a Nobel Prize.", "answer": "Marie Curie", "points": 500}
    ]},
    {"name": "Math", "questions": [
      {"text": "15 × 12 = ?", "answer": "180", "points": 100},
      {"text": "The value of π (pi) to two decimal places.", "answer": "3.14", "points": 200},
      {"text": "The square root of 144.", "answer": "12", "points": 300},
      {"text": "A triangle has two angles measuring 45° and 60°. What is the third angle?", "answer": "75°", "points": 400},
      {"text": "2 to the power of 10.", "answer": "1,024", "points": 500}
    ]},
    {"name": "Language", "questions": [
      {"text": "The most spoken language in the world by total number of speakers.", "answer": "English", "points": 100},
      {"text": "In English grammar, this part of speech modifies a verb, adjective, or other adverb.", "answer": "Adverb", "points": 200},
      {"text": "This term describes a word that means the opposite of another word.", "answer": "Antonym", "points": 300},
      {"text": "The Greek alphabet contains this many letters.", "answer": "24", "points": 400},
      {"text": "The official language of Brazil.", "answer": "Portuguese", "points": 500}
    ]}
  ]},
  {"name": "Round 2", "categories": [
    {"name": "Geography", "questions": [
      {"text": "The capital city of Canada.", "answer": "Ottawa", "points": 200},
      {"text": "This country contains more natural lakes than every other country in the world combined.", "answer": "Canada", "points": 400},
      {"text": "The longest mountain range in the world.", "answer": "The Andes", "points": 600},
      {"text": "The Strait of Gibraltar separates these two continents.", "answer": "Europe and Africa", "points": 800},
      {"text": "This African country is the most populous on the continent.", "answer": "Nigeria", "points": 1000}
    ]},
    {"name": "Science", "questions": [
      {"text": "The atomic number of carbon.", "answer": "6", "points": 200},
      {"text": "The hardest natural substance on Earth.", "answer": "Diamond", "points": 400},
      {"text": "The name for the outermost layer of the Earth.", "answer": "The crust", "points": 600},
      {"text": "This subatomic particle has a negative electric charge and orbits the nucleus.", "answer": "Electron", "points": 800, "is_double": true, "double_type": "wagerable"},
      {"text": "The approximate temperature of the surface of the Sun in degrees Celsius.", "answer": "5,500°C (accept 5,000–6,000°C)", "points": 1000}
    ]},
    {"name": "History", "questions": [
      {"text": "The French Revolution began in this year.", "answer": "1789", "points": 200},
      {"text": "The first emperor of the Roman Empire.", "answer": "Augustus (Caesar Augustus)", "points": 400},
      {"text": "The Berlin Wall fell in this year.", "answer": "1989", "points": 600},
      {"text": "Machu Picchu was built by this ancient civilization.", "answer": "The Inca (Incan Empire)", "points": 800},
      {"text": "The Titanic sank in this year.", "answer": "1912", "points": 1000}
    ]},
    {"name": "Math", "questions": [
      {"text": "20% of 250.", "answer": "50", "points": 200},
      {"text": "The formula for the area of a circle.", "answer": "πr²", "points": 400},
      {"text": "The next prime number after 89.", "answer": "97", "points": 600, "is_double": true, "double_type": "wagerable"},
      {"text": "If f(x) = 3x² + 2x − 1, what is f(2)?", "answer": "15", "points": 800},
      {"text": "The sum of interior angles in a hexagon.", "answer": "720°", "points": 1000}
    ]},
    {"name": "Language", "questions": [
      {"text": "This term describes words that phonetically imitate the sound they describe, such as 'buzz' or 'sizzle'.", "answer": "Onomatopoeia", "points": 200},
      {"text": "Julius Caesar's famous Latin phrase meaning 'I came, I saw, I conquered'.", "answer": "Veni, Vidi, Vici", "points": 400},
      {"text": "The United Nations has this many official languages.", "answer": "6 (Arabic, Chinese, English, French, Russian, Spanish)", "points": 600},
      {"text": "A word or phrase that reads the same forwards and backwards is called this.", "answer": "Palindrome", "points": 800},
      {"text": "The world's oldest known written language, originating in ancient Mesopotamia.", "answer": "Sumerian", "points": 1000}
    ]}
  ]}
],
"final_jeopardy": {"category": "World History", "text": "This 1815 battle near Brussels marked Napoleon Bonaparte's final defeat and ended his rule as Emperor of France.", "answer": "The Battle of Waterloo"}}
$template$::jsonb as doc;

create temp table demo_games (id uuid, title text, penalty boolean, final boolean, round_count int, teams text[], created_at timestamptz);
insert into demo_games values
  ('b0000000-0000-4000-8000-000000000001', 'Demo Trivia Night', true, true, 2,
   '{Know-It-Owls,Quizzly Bears,Trivia Newtons,Smarty Pants}', now() - interval '1 day'),
  ('b0000000-0000-4000-8000-000000000002', 'Lunchtime Quickfire', false, false, 1,
   '{Sales,Engineering,Design}', now() - interval '3 days');

insert into public.games (id, admin_id, title, wrong_answer_penalty, final_jeopardy_enabled, final_jeopardy_question, created_at, updated_at)
select g.id, 'a0000000-0000-4000-8000-000000000001', g.title, g.penalty, g.final,
  case when g.final then t.doc -> 'final_jeopardy' end, g.created_at, g.created_at
from demo_games g, template t;

-- Team colors follow the editor's palette order.
insert into public.teams (game_id, name, color, "order")
select g.id, name, (array['#EF4444', '#F97316', '#EAB308', '#22C55E'])[i], i - 1
from demo_games g, unnest(g.teams) with ordinality as team(name, i);

create temp view template_questions as
select g.id as game_id, ri, r ->> 'name' as round_name, ci, c ->> 'name' as category_name, qi, q
from demo_games g, template t,
  jsonb_array_elements(t.doc -> 'rounds') with ordinality as round(r, ri),
  jsonb_array_elements(r -> 'categories') with ordinality as category(c, ci),
  jsonb_array_elements(c -> 'questions') with ordinality as question(q, qi)
where ri <= g.round_count;

insert into public.rounds (id, game_id, name, "order")
select distinct extensions.uuid_generate_v5(game_id, format('r%s', ri)), game_id, round_name, ri - 1
from template_questions;

insert into public.categories (id, round_id, name, "order")
select distinct extensions.uuid_generate_v5(game_id, format('r%s/c%s', ri, ci)),
  extensions.uuid_generate_v5(game_id, format('r%s', ri)), category_name, ci - 1
from template_questions;

insert into public.questions (id, category_id, points, text, answer, "order", is_double, double_type)
select extensions.uuid_generate_v5(game_id, format('r%s/c%s/q%s', ri, ci, qi)),
  extensions.uuid_generate_v5(game_id, format('r%s/c%s', ri, ci)),
  (q ->> 'points')::int, q ->> 'text', q ->> 'answer', qi - 1,
  coalesce((q ->> 'is_double')::boolean, false), q ->> 'double_type'
from template_questions;
