# TechSpark: Product & Technical Specification

> **For the AI agent building this app:** this file is the source of truth. Read it fully before
> writing code. Work through the **Build Plan** (section 12) in order. After each task: run the
> checks, commit, and push (section 13). If the repository already contains code, compare it with
> this spec, check off what exists, and continue from the first unfinished task.

---

## 1. Product summary

TechSpark teaches JavaScript and software-engineering fundamentals to **kids aged 10–13**.
It is modelled on the *learn-by-doing* style of Brilliant (short interactive steps) and Structy
(clear concept path, practice problems checked by tests). It must not copy either site's branding,
text or visuals.

**Core loop:** read a short explanation → predict what code does → write code → get instant
feedback from hidden tests → earn XP → unlock the next lesson.

**Users**

| User | Signs in with | Can do |
|---|---|---|
| Parent | OAuth (Google, optional Microsoft) | Create child profiles, give consent, see progress, reset PIN, delete child |
| Teacher | OAuth (Google, optional Microsoft) | Create classes, add students, see class progress and who needs help |
| Student (10–13) | Class code + username + 4-digit PIN | Take lessons, earn XP, keep a streak |

**Tone & design:** clean and grown-up (the kids are 10–13, not 6). Not cartoony. Encouraging,
plain language and short sentences.

---

## 2. Legal constraint that shapes the design: COPPA

Students are under 13. In the US (COPPA), and under GDPR-K in Europe, collecting a child's
personal data requires **verifiable parental consent**. Google also does not give normal accounts
to under-13s. Therefore:

- **Children never sign in with OAuth and never enter an email address.**
- An **adult creates every student profile** and ticks a consent checkbox. Store
  `consentAt`, `consentById`, and `consentType` (`"parent"` or `"school"`).
- Store the **minimum** data for a child: nickname, username, bcrypt-hashed PIN, avatar colour,
  progress, and code submissions. No real names required, no email, no photos, no location.
- **No child-to-child communication**: no chat, comments, public profiles or public leaderboards.
- Adults can **permanently delete** a student and all of their data (cascade delete).
- Show a tip in the add-student form: "Use a nickname rather than a full name."

---

## 3. Tech stack (pin these versions)

| Area | Choice |
|---|---|
| Framework | Next.js **15.5.x**, App Router, TypeScript, `src/` dir, `@/*` import alias |
| UI | React 19, Tailwind CSS **v4** (`@tailwindcss/postcss`) |
| Fonts | Geist + Geist Mono via `next/font/google` |
| Database | PostgreSQL (Supabase or Neon in prod; local Postgres in dev) |
| ORM | Prisma **6.16.x** (`postinstall: prisma generate`) |
| Adult auth | Auth.js / `next-auth@5.0.0-beta.29` + `@auth/prisma-adapter`, **JWT session strategy** |
| Student auth | Custom signed httpOnly cookie using `jose` (HS256, secret = `AUTH_SECRET`) |
| Hashing | `bcryptjs` (cost 10) |
| Validation | `zod` v3 |
| Code editor | `@uiw/react-codemirror` + `@codemirror/lang-javascript`; add `@codemirror/state` and `@codemirror/view` as direct deps at versions that **dedupe** (check with `npm ls @codemirror/view`) |
| Tests | Vitest (unit/content), Playwright (e2e) |
| Hosting | Vercel |

`next.config.ts` sets `distDir: process.env.NEXT_DIST_DIR || ".next"`, so a dev server and a
production build can run side by side during e2e tests.

---

## 4. Environment variables (`.env.example`, committed; `.env` never committed)

```
DATABASE_URL="postgresql://user:password@host:5432/techspark"
AUTH_SECRET=""                      # npx auth secret
AUTH_GOOGLE_ID=""                   # redirect: https://DOMAIN/api/auth/callback/google
AUTH_GOOGLE_SECRET=""
AUTH_MICROSOFT_ENTRA_ID_ID=""       # optional
AUTH_MICROSOFT_ENTRA_ID_SECRET=""
AUTH_MICROSOFT_ENTRA_ID_ISSUER="https://login.microsoftonline.com/common/v2.0"
AUTH_DEV_LOGIN="false"              # "true" only in local dev
```

`.gitignore` must contain `.env*` followed by `!.env.example`, plus `.next-dev/`.

Only register an OAuth provider when its env vars are set. When `AUTH_DEV_LOGIN === "true"` **and**
`NODE_ENV !== "production"`, add a Credentials provider with id `"dev"` that upserts a user by email
(for local testing without Google). It must never be active in production.

---

## 5. Data model (`prisma/schema.prisma`)

Include the standard Auth.js models (`User`, `Account`, `Session`, `VerificationToken`).
Extend `User` with `role AdultRole?` (null until onboarding) and `classrooms Classroom[]`.

```prisma
enum AdultRole { PARENT TEACHER }
enum ClassroomKind { FAMILY CLASS }
enum ProgressStatus { IN_PROGRESS COMPLETED }

model Classroom {
  id        String        @id @default(cuid())
  name      String
  code      String        @unique        // 6 chars from "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
  kind      ClassroomKind
  ownerId   String
  owner     User          @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  students  Student[]
  createdAt DateTime      @default(now())
}

model Student {
  id            String   @id @default(cuid())
  nickname      String
  username      String                    // ^[a-z0-9_]{3,20}$, unique per classroom
  pinHash       String
  avatar        String   @default("spark") // colour key
  classroomId   String
  classroom     Classroom @relation(fields: [classroomId], references: [id], onDelete: Cascade)
  consentAt     DateTime
  consentById   String
  consentType   String                    // "parent" | "school"
  xp            Int      @default(0)
  streakCount   Int      @default(0)
  lastActiveDay String?                   // "YYYY-MM-DD" UTC
  failedLogins  Int      @default(0)
  lockedUntil   DateTime?
  createdAt     DateTime @default(now())
  progress      LessonProgress[]
  submissions   Submission[]
  @@unique([classroomId, username])
}

model LessonProgress {
  id          String         @id @default(cuid())
  studentId   String
  student     Student        @relation(fields: [studentId], references: [id], onDelete: Cascade)
  lessonSlug  String
  status      ProgressStatus @default(IN_PROGRESS)
  stepIndex   Int            @default(0)
  attempts    Int            @default(0)   // failed code runs; used for "needs help"
  xpEarned    Int            @default(0)
  startedAt   DateTime       @default(now())
  completedAt DateTime?
  updatedAt   DateTime       @updatedAt
  @@unique([studentId, lessonSlug])
}

model Submission {
  id         String   @id @default(cuid())
  studentId  String
  student    Student  @relation(fields: [studentId], references: [id], onDelete: Cascade)
  lessonSlug String
  stepId     String
  code       String   @db.Text            // truncate to 20,000 chars
  passed     Boolean
  createdAt  DateTime @default(now())
  @@index([studentId, lessonSlug])
}
```

---

## 6. Routes & pages

| Route | Who | Purpose |
|---|---|---|
| `/` | public | Landing page: hero, product preview, "how it works" (Predict / Build / Level up), curriculum grid (available + coming soon), parents & teachers privacy section |
| `/signin` | adults | OAuth buttons ("Continue with Google/Microsoft"), dev login form when enabled, link to `/student` |
| `/onboarding` | adult with no role | Choose "I'm a parent" / "I'm a teacher". Parent → auto-create a FAMILY classroom named "My family" |
| `/dashboard` | adult | Per classroom: name, big class code, student table (avatar, nickname, username, progress bar `done/total`, current lesson, "Needs help" badge, level + XP, live streak, last active), collapsible **Add a student** panel. Teachers also see **Create a class** |
| `/dashboard/students/[id]` | owning adult | Stats (lessons, level, XP, streak), per-unit lesson status list with failed-run counts, reset PIN form, delete student (with `confirm()`), consent record |
| `/student` | students | Class code / username / PIN form |
| `/learn` | student | Header (logo, streak flame, level bar, avatar menu with sign out), "Continue" card, unit map with lesson nodes (done ✓ / current / open / locked 🔒 / boss ★), coming-soon units |
| `/learn/[slug]` | student | Lesson player. Redirect to `/learn` if locked, to `/student` if not signed in |
| `/api/auth/[...nextauth]` | — | Auth.js handlers |

Helpers:
- `requireAdult({ allowNoRole })` (server-only): redirects to `/signin` or `/onboarding`.
- `getStudentId()` / `getStudent()` (server-only): read and verify the student cookie.
- Adults may only read or modify students in classrooms they own. Check this on **every** action.

---

## 7. Server actions

`src/app/actions/adult.ts`
- `signInWith(provider, formData?)`, `signOutAdult()`
- `chooseRole(formData)`: sets the role once; a parent gets a FAMILY classroom.
- `createClassroom(prev, formData)`: name of 2–40 chars; unique random code.
- `addStudent(prev, formData)`: zod-validate nickname (1–30), username, PIN (`^\d{4}$`), avatar
  (a known key), and consent (`"on"` required). Verify classroom ownership and that the username is
  unique. Hash the PIN. On success return a message naming the class code and username.
- `resetPin(prev, formData)`: also clears `failedLogins` and `lockedUntil`.
- `deleteStudent(formData)`: hard delete (cascades), then redirect to `/dashboard`.

`src/app/actions/student.ts`
- `studentLogin(prev, formData)`: normalise the code to UPPERCASE and the username to lowercase.
  Use one generic error message. 5 failures → lock for 10 minutes. **Return `code` and `username`
  in the error state** and use them as `defaultValue`s, because React 19 resets forms after an
  action and kids should not have to retype everything.
- `studentLogout()`
- `saveProgress({ lessonSlug, stepIndex, attempt?, complete? })`:
  - Require a student; the lesson must exist and be **unlocked**.
  - Upsert progress. `stepIndex` only moves forward. A failed attempt does `attempts++`.
    Every attempt is saved as a `Submission`.
  - Any save updates the daily streak.
  - On `complete`: `updateMany where status = IN_PROGRESS → COMPLETED`. Award `lesson.xp` **only
    if count === 1** (race-safe, so XP is given once). The client never sends XP amounts.
  - Return `{ xpGained, totalXp, level, leveledUp, streak, nextSlug }`.

---

## 8. Gamification rules (`src/lib/game.ts`, pure functions, unit tested)

- XP needed to reach level L: `25 * (L - 1) * (L + 2)` → 0, 100, 250, 450, 700, 1000…
- `levelInfo(xp)` → `{ level, intoLevel, levelSize, toNext }`
- Streak: same UTC day → unchanged (minimum 1); the next consecutive day → +1; a gap → reset to 1.
  The displayed "live" streak is 0 if the last activity was before yesterday.
- Lessons unlock **linearly** across all units: a lesson opens when the previous one is completed.
- Lesson XP: normal lesson 50, boss 100–150.
- "Needs help" = the current lesson's progress has `attempts >= 5`.

---

## 9. Lesson content format (`src/content/`)

Lessons are plain TypeScript data. Adding lessons must never require UI changes.

```ts
type TestBase = { label: string; setup?: string };
type CodeTest =
  | (TestBase & { type: "output"; lines: string[] })        // exact output lines (trailing spaces ignored)
  | (TestBase & { type: "outputIncludes"; text: string })
  | (TestBase & { type: "logCount"; min: number })
  | (TestBase & { type: "check"; expr: string })            // truthy after run; `__logs` = printed lines
  | { type: "codeIncludes"; label: string; pattern: string; hint?: string }; // regex on source

type Step =
  | { kind: "explain"; id; title; body }                     // mini-markdown
  | { kind: "predict"; id; title; prompt; code; options: string[]; answer: number; explanation }
  | { kind: "code"; id; title; prompt; setup?; starter; tests: CodeTest[]; hints: string[]; solution };

type Lesson = { slug; title; summary; minutes; xp; boss?: boolean; steps: Step[] };
type Unit = { id; number; title; concept; description; lessons: Lesson[] };
```

- `setup` = hidden code prepended before the student's code (e.g. `let age = 12;`). It is shown
  read-only as "Given". A test may override `setup` to try other values (Structy-style testing).
- Mini-markdown (render with React elements, **never** `dangerouslySetInnerHTML`): paragraphs,
  ` ```js ` blocks, `- ` lists, `` `inline code` ``, `**bold**`, `*italic*`.
- `src/content/index.ts` exports `units`, `upcomingUnits`, `allLessons`, `getLesson`, `isUnlocked`,
  `nextLesson`, `currentLesson`, `totalLessons`.

### Curriculum

| Unit | Title | Lessons (★ = boss) | Status |
|---|---|---|---|
| 1 | First Words | Hello, World · Order Matters · Bugs & Comments · ★ Launch Sequence | Phase 1 |
| 2 | Variables | Boxes With Labels · Math Machine (incl. `%`) · Joining Strings (+, template literals) · Keeping Score (reassign, `+=`, const) · ★ The Shopkeeper | Phase 1 |
| 3 | Decisions | True or False · If This, Then That · More Than Two Choices (else if, &&, \|\|) · ★ Dungeon Door (incl. FizzBuzz) | Phase 1 |
| 4 | Loops | for, while, drawing patterns (turtle canvas) | Phase 4 |
| 5 | Functions | parameters, return, reuse | Phase 4 |
| 6 | Arrays | lists, looping over lists | Phase 4 |
| 7 | Objects | properties, describing things | Phase 4 |
| 8 | The Web Page | DOM, events, buttons | Phase 4 |
| 9 | Debugging Like a Pro | reading errors, systematic fixing | Phase 4 |
| 10 | Thinking Like an Engineer | decomposition, linear search, simple sort, testing | Phase 4 |
| 11 | Capstone | build your own small game | Phase 4 |

Each lesson has 4–6 steps and mixes all three step kinds. Every code step has 2–3 hints that get
more specific. Boss lessons test multiple setups, including edge cases (e.g. 10 for "10 or older").

---

## 10. Code runner (`src/lib/runner/`)

- `core.ts` exports `runUserCode(code, checks)`. It **must be fully self-contained** (no imports or
  outer references) because it is stringified with `.toString()` into a Blob-URL **Web Worker**.
  - Wraps the code in `new Function(...)` under `"use strict"`, with parameters that shadow
    `console` (fake, captures logs), `__logs`, `fetch`, `XMLHttpRequest`, `importScripts`,
    `WebSocket`, `postMessage`, `self`, `globalThis`, `indexedDB`, `caches`.
  - Formats values like a console: strings plain at top level, quoted inside arrays and objects;
    `[1, 'b']`, `{ x: 2 }`.
  - Max 300 log lines. Check expressions are evaluated in the same scope after the code runs.
- `client.ts`: a new Worker per run, **terminated after 2000 ms** (shown as a timeout error).
  `runAndGrade(code, tests, defaultSetup)` groups tests by setup (one run per group) and shows the
  output of the default-setup run.
- `grade.ts`: `groupTests`, `gradeTest`, and `friendlyError(err)`, which maps JS errors to kid
  language. Examples:
  - `x is not defined` → "JavaScript doesn't know what `x` is. Check the spelling (capital letters matter!) or create it first with `let`."
  - Assigning to a const → suggest `let`.
  - Missing quote, bracket or brace → a punctuation hint.
  - Timeout → "Check for a loop that never stops."
- An output-test failure detail names the first differing line: `Line 1: expected "…" but got "…"`.

---

## 11. Lesson player UX (`src/components/lesson/`)

- **Top bar:** close (X → `/learn`), segmented progress bar (green = done, orange = current), "n / N".
- **Bottom bar (sticky):** Back, Continue / Finish lesson. Continue is **disabled until the step is
  done**, and disabled buttons must look clearly disabled (grey).
  - Explain = done immediately.
  - Predict = done when correct, or after 2 wrong answers (then the answer is revealed).
  - Code = done when all tests pass.
- **Predict:** lettered options (A–D) in monospace, `whitespace-pre` for multi-line options.
  "Check" button. After one miss show "Not quite"; afterwards show the explanation.
- **Code:** two columns on desktop (instructions | editor), stacked on mobile.
  - Dark CodeMirror theme, font size 15, autocompletion off, Reset button.
  - **Run & check** button, plus **Ctrl/Cmd+Enter** registered with `Prec.highest` (otherwise
    CodeMirror's default binding wins).
  - Output panel, friendly error panel, test checklist (✓/✗ with detail).
  - "Get a hint" reveals hints one at a time. "Show a solution" appears only after all hints are
    shown and there have been 2+ failed runs.
  - Drafts are saved per step in `localStorage` (wrap in try/catch).
- Save progress on every Continue (fire-and-forget). Record every run as an attempt.
- **Completion screen:** check animation, "+XP", level, streak, a level-up banner, Next lesson /
  Back to map.

### Design tokens (Tailwind v4 `@theme`)

```
paper #fafaf9  card #ffffff  ink #1c1917  muted #78716c  line #e7e5e4
spark #ea580c  spark-soft #fff1e7  good #15803d  good-soft #ecfdf3
bad #b91c1c  bad-soft #fef2f2  code #1e1e2e
```

Reusable classes must be defined with **`@utility`** (not `@layer components`; Tailwind v4 cannot
`@apply` those): `btn`, `btn-primary` (ink), `btn-spark` (orange, grey when disabled), `btn-ghost`,
`card`, `input`, `label`, `eyebrow`.
Avatar colours: spark, ocean `#0369A1`, forest `#15803D`, violet `#6D28D9`, rose `#BE123C`,
slate `#334155`. Avatars show the nickname's initial on the colour.
Layouts must work at 390 px width with no horizontal scroll.

---

## 12. Build plan

Each task ends with: `npm test && npm run lint && npm run build` passing, then commit + push (§13).

### Phase 1: MVP
- [x] 1.1 Scaffold Next.js + Tailwind v4 + ESLint; design tokens; layout; Logo; README.
- [ ] 1.2 Prisma schema + first migration; `src/lib/db.ts` singleton.
- [ ] 1.3 Auth.js (Google, optional Microsoft, dev login), `/signin`, `/onboarding`, `requireAdult`.
- [ ] 1.4 Dashboard: classrooms, create class, add student (consent), student table.
- [ ] 1.5 Student detail page: stats, per-lesson status, reset PIN, delete.
- [ ] 1.6 Student cookie session, `/student` login with lockout, sign out.
- [ ] 1.7 Content types + Units 1–3 (13 lessons) + `tests/content.test.ts` (every solution passes
      its tests; every starter does **not**).
- [ ] 1.8 Runner (core / client / grade) + `tests/game.test.ts` (levels, streaks, runner, friendly errors, no network).
- [ ] 1.9 `/learn` map and `/learn/[slug]` lesson player; `saveProgress` with server-side XP.
- [ ] 1.10 Landing page.
- [ ] 1.11 Playwright e2e: parent dev-login → onboarding → add student → student wrong PIN (fields
      kept) → right PIN → finish "Hello, World" (wrong predict, failing run, hint, infinite loop
      times out, pass) → completion shows +50 XP → locked lesson redirects → dashboard shows 1/13.
      Also screenshot a phone viewport.

### Phase 2: Engagement
- [ ] 2.1 Badges (`Badge` model): first lesson, first boss, 3/7/30-day streak, unit complete, no-hint
      boss. Toast when earned; shelf on `/learn`.
- [ ] 2.2 Avatar unlocks: new colours and shapes at levels 3, 5, 8.
- [ ] 2.3 Turtle/canvas world: a sandboxed renderer the worker sends drawing commands to
      (`forward`, `turn`, `penColor`). New test type `drawing` that compares the command list.
- [ ] 2.4 Weekly parent summary email (opt-in, Resend). The adult's email only.

### Phase 3: Classrooms
- [ ] 3.1 Assign lessons with due dates; assignment view for students.
- [ ] 3.2 Class view: heat-map of students × lessons, filter "needs help", view a student's latest submission.
- [ ] 3.3 CSV import of students (nickname, username, PIN) with a printable login-cards PDF.
- [ ] 3.4 Opt-in class leaderboard (nicknames only, teacher toggle, off by default).

### Phase 4: Full curriculum
- [ ] 4.1–4.8 Units 4–11 (§9), each with 4–6 lessons + a boss, all covered by content tests.
- [ ] 4.9 Optional AI hint helper: server route, rate-limited, never gives the full solution,
      strict kid-safe system prompt, logs visible to the adult, off unless the adult enables it.
- [ ] 4.10 School SSO (Google Workspace for Education / Clever) for teachers' rosters.

---

## 13. Agent git workflow (mandatory)

The agent commits and pushes its own work. The user should never need to run git by hand.

1. **Before starting:** `git status` and `git pull --rebase`. If there is no remote,
   `git remote add origin https://github.com/banji-oguntade/TechSpark.git`.
2. **Branching:** for each phase, work on `phase-N-short-name` (e.g. `phase-2-engagement`),
   created from the latest `main`. Small fixes can go on `fix/short-name`.
3. **After every completed task in §12:**
   - Run `npm test && npm run lint && npm run build`. **Do not commit if anything fails**; fix it first.
   - `git add -A`, then check `git status` and make sure no `.env` or other secret file is staged.
   - Commit with a Conventional Commit message: `feat(dashboard): add reset PIN form (task 1.5)`.
     Use `feat` / `fix` / `test` / `docs` / `refactor` / `chore`.
   - `git push -u origin <branch>`. On a network error, retry up to 3 times.
   - Tick the task's checkbox in this file in the same commit.
4. **End of a phase:** push, then open a pull request into `main` with `gh pr create --fill`
   (if `gh` is installed and authenticated). Otherwise tell the user the branch is ready to merge.
5. **Never:** force-push to `main`, rewrite published history, commit `.env`, `node_modules`,
   `.next`, or `.next-dev`, or skip failing tests.
6. If a push is rejected for authentication, stop and tell the user exactly what failed. Do not
   try to work around credentials.

---

## 14. Definition of done (every task)

- Meets this spec; TypeScript strict with no `any` unless justified.
- Unit tests for new logic; content tests for new lessons; the e2e flow still passes.
- Works at 390 px (phone) and 1280 px (desktop).
- Accessible: labels on inputs, visible focus rings, buttons are `<button>`, colour is not the only signal.
- No child PII added beyond §2. Every server action checks ownership and authentication.
- Committed and pushed per §13.
