# TechSpark

TechSpark teaches JavaScript to kids aged 10–13. Lessons are short: read, predict, write code, and get instant feedback from hidden tests.

Adults sign in with Google (or Microsoft, if configured) and create student profiles. Students sign in with a class code, a username, and a 4-digit PIN. Children never sign in with Google and never enter an email address.

## Local setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL`, `AUTH_SECRET`, and `AUTH_DEV_LOGIN="true"`.
2. Start Postgres: `docker compose up -d`
3. Install and migrate:

```bash
npm install
npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm test` — unit and content tests
- `npm run lint` — ESLint
- `npm run build` — production build
- `npm run test:e2e` — Playwright

See `SPEC.md` for the product and technical source of truth.
