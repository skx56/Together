# Together

### Shared spaces for the people you actually coordinate with.

Together turns messy group chat into clear ownership — tasks, events, notes, and conversation, organized by **space**. Family dinner plans, friend trips, work crews, clubs: each space stays fully separate, with its own people, calendar, and home feed.

Built for the **OpenAI Hackathon**, with assistance from **GPT-5.6**.

<br />

<p align="center">
  <a href="https://together-app-blue.vercel.app"><strong>Live demo →</strong></a>
  &nbsp;·&nbsp;
  <a href="https://together-app-blue.vercel.app/sign-up">Create an account</a>
</p>

---

## What it does

| Capability | Detail |
| --- | --- |
| **Spaces** | Isolated rooms (Slack-style). Work in one space never leaks into another. Color-coded, invite-only. |
| **Home** | The living task board — due dates, owners, tags, status pulses, one-click complete. |
| **Tell Together** | Plain-English commands: *“Tennis at 4pm on 25th July”* → correct event + Home item, in your timezone. |
| **Calendar** | Month / week / year views for shared events and dated work. |
| **Chat** | Space-wide chat plus per-task threads so context stays attached to the work. |
| **Notes** | Capture decisions, links, and source material the group needs to remember. |
| **Invites** | Share a link; people join the right space with the right role. |
| **Assignments** | Give someone a task — they own it on Home (optional email notify via Resend). |
| **Day & night** | A calm mint day theme and a warm charcoal night mode. |

---

## Product principles

- **One space = one world.** No cross-contamination between spaces.
- **Say it, don’t form it.** Tell Together understands dates, times, people, and intent.
- **Ownership is visible.** Every open item shows who owns it and when it matters.
- **Free-tier first.** Designed to run on generous free developer platforms end to end.

---

## Technology

### Application

| Layer | Choice |
| --- | --- |
| Framework | **Next.js 14** (App Router) |
| Language | **TypeScript** |
| UI | **React 18**, custom CSS, **Lucide** icons |
| Auth | **Clerk** (email / Google, middleware-protected routes) |
| Database | **Neon** serverless Postgres |
| ORM | **Prisma 5** |
| Hosting | **Vercel** |
| PWA bits | Web app manifest + service worker registration |

### Intelligence

| Piece | Choice |
| --- | --- |
| Natural-language commands | Local timezone-aware intent parser (`Tell Together`) |
| Optional LLM upgrade | **Groq** or **Gemini** free tiers (app works without them) |
| Hackathon authorship | Assisted by **GPT-5.6** |

### Optional integrations

| Piece | Choice |
| --- | --- |
| Assignment email | **Resend** free tier |
| Identity sync | Clerk user profile → Prisma `User` |

---

## Architecture (at a glance)

```
Browser (Next.js + Clerk)
        │
        ▼
  App Router API  ──────►  Prisma  ──────►  Neon Postgres
        │
        ├─ Tell Together (local parser ± Groq/Gemini)
        └─ Optional Resend (assignment mail)
```

Each space scopes **tasks**, **events**, **messages**, **notes**, and **memberships**. Switching spaces clears the client feed and reloads only that space’s data.

---

## Quick start

```bash
git clone https://github.com/skx56/Together.git
cd Together
cp .env.example .env.local
npm install
npx prisma db push
npm run dev -- -p 3030
```

Open [http://localhost:3030](http://localhost:3030).

### Environment

```bash
# Required — Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Required — Neon
DATABASE_URL=

# Optional — Tell Together LLM
GROQ_API_KEY=
# GEMINI_API_KEY=

# Optional — assignment emails
# RESEND_API_KEY=
# EMAIL_FROM="Together <onboarding@resend.dev>"
```

### Deploy

```bash
npx vercel
```

Set the same env vars on the Vercel project. Add your production URL in the Clerk dashboard (domains / redirects).

**Production:** [https://together-app-blue.vercel.app](https://together-app-blue.vercel.app)

---

## Repository map

```
app/
  api/           REST routes — spaces, tasks, events, messages, notes, invites, tell
  workspace.tsx  Signed-in product shell
  page.tsx       Marketing + auth gate
lib/
  ask.ts         Tell Together intent parsing
  auth.ts        Clerk ↔ Prisma user bridge
  prisma.ts      DB client
  time.ts        Timezone-safe wall clocks
  email.ts       Assignment notifications
prisma/
  schema.prisma  Spaces, members, tasks, events, messages, sources, invites
```

---

## Built with

**Next.js · React · TypeScript · Clerk · Neon · Prisma · Vercel · Lucide**  
Optional: **Groq · Gemini · Resend**

Assisted by **GPT-5.6** for the OpenAI Hackathon.

---

<p align="center">
  <em>Coordinate life — together.</em>
</p>
