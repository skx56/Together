# Together

Together is the shared memory for people who coordinate life together: family, friends, teammates, clubs, care circles, and work groups. This repository currently contains a premium, zero-infra-cost app slice: Clerk-backed Google/email auth routes, a seeded workspace, plan, sources, decision desk, source-backed evidence drawer, command palette, continuity score, handoff brief, local persistence, offline shell service worker, PWA manifest, Prisma data model, and seed-backed plan API.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. With Clerk keys configured, signed-out users can create an account with Google/email and signed-in users land in the workspace. Without Clerk keys, the app stays in local preview mode.

If another app already owns port 3000, run:

```bash
npm run dev -- --hostname 127.0.0.1 --port 3002
```

Then open `http://127.0.0.1:3002`.

## Demo API

`GET /api/demo/plan` returns the deterministic Mom’s Week plan used for the $0 runtime path. It intentionally has no dependency on an OpenAI key, database, auth provider, or storage provider.

## Auth Setup

1. Create a Clerk app and enable Google under Social connections.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
4. Restart `npm run dev`.

The auth screens live at `/sign-in` and `/sign-up`, and the root app is wrapped in Clerk middleware/provider when keys are present.

## Demo flows to try

- Press `Cmd/Ctrl+K` to jump between Plan, Today, Sources, Handoff, Continuity, and Settings.
- Open **Why this exists** to see the evidence drawer with cited source snippets.
- Add a source in **Sources** and refresh the plan. The demo stores local state in your browser.
- Assign Rohan as backup in **Continuity** and watch the score update.
- Copy or share the **Handoff** brief.

## Next integration steps

1. Add Clerk user synchronization into Prisma.
2. Generate the Prisma client and connect Neon using `.env.example`.
3. Move the seed response into database-backed spaces, sources, and analyses.
4. Add the optional OpenAI organize route behind a daily quota and source hash.

The UI is designed to keep the demo path usable while those services are configured.
