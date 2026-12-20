# Jeopardy Host

Host your own Jeopardy game: build it at `/admin`, run it from a phone and show the board on a TV.

## Run it locally

Needs Node.js 20.9 or later and Docker. The database, sign-in, Realtime and image storage run in a local
Supabase stack (Supabase CLI 3.5.0 through `npx`, so nothing else to install).

```bash
npm ci
npm run db:start            # starts the stack, applies supabase/migrations, loads supabase/seed.sql
cp .env.example .env.local  # points the app at the local stack
npm run dev                 # http://localhost:3000
```

Sign in as `host@example.com` with the password `jeopardy-demo`. That account exists only in the local
seed, with two demo games built from `public/jeopardy-template.json`.

`npm run db:reset` rebuilds the database from the migrations and the seed; `npm run db:stop` stops the stack.
The stack's API listens on port 54421 and Postgres on 54422, so it can run beside another local Supabase project.
