This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
