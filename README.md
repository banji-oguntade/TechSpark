# TechSpark

TechSpark teaches JavaScript to kids aged 10–13. Lessons are short: read, predict, write code, and get instant feedback from hidden tests.

Adults sign in with Google (or Microsoft, if configured) and create student profiles. Students sign in with a class code, a username, and a 4-digit PIN. Children never sign in with Google and never enter an email address.

## Local setup

1. Copy `.env.example` to `.env`. Set `DATABASE_URL` and `DIRECT_URL` to the same local database, set `AUTH_SECRET`, and set `AUTH_DEV_LOGIN="true"`.
2. Start Postgres: `docker compose up -d`
3. Install and migrate:

```bash
npm install
npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Dev login is only for this local server. It must stay off in production.

## Production

Deploy the app on Vercel and the database on Neon.

1. Create a Neon project. Copy the pooled connection string into `DATABASE_URL` and the direct connection string into `DIRECT_URL`.
2. Create a Vercel project from this repo. The build command in `vercel.json` runs `prisma migrate deploy` before `next build`.
3. In Google Cloud, create an OAuth client. Set the redirect to `https://YOUR_DOMAIN/api/auth/callback/google`.
4. Set these Vercel environment variables:
   - `DATABASE_URL` and `DIRECT_URL`
   - `AUTH_SECRET` from `npx auth secret`
   - `AUTH_URL` as the production origin, such as `https://your-domain.vercel.app`
   - `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`
   - `AUTH_DEV_LOGIN` unset or `"false"`
5. Optional: `AUTH_MICROSOFT_ENTRA_ID_ID` and `AUTH_MICROSOFT_ENTRA_ID_SECRET` for Microsoft sign-in.

Production refuses to start adult sign-in when `AUTH_SECRET` is missing, when no OAuth provider is configured, or when `AUTH_DEV_LOGIN` is `"true"`.

## Scripts

- `npm test` — unit and content tests
- `npm run lint` — ESLint
- `npm run build` — production build
- `npm run test:e2e` — Playwright

See `SPEC.md` for the product and technical source of truth.
