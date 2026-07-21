# Together

Together is a shared workspace for people who coordinate life together: family, friends, teammates, clubs, care circles, and work groups. A new authenticated user starts with an empty account, creates a space, invites people with a link, then adds context, conversations, tasks, and calendar items as the space grows. The public landing page includes audience-specific product pages and the signed-in workspace focuses on spaces, context, chat, calendar, and settings.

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

`GET /api/demo/plan` remains available for the local preview path. It intentionally has no dependency on an OpenAI key, database, auth provider, or storage provider.

## Auth Setup

1. Create a Clerk app and enable Google under Social connections.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
4. Restart `npm run dev`.

The auth screens live at `/sign-in` and `/sign-up`, and the root app is wrapped in Clerk middleware/provider when keys are present.

## Local preview flows to try

- Without Clerk keys, the app runs in local preview mode with sample content.
- With Clerk keys, sign in to create a fresh space and use the invite link from Settings.
- Calendar supports month, week, and agenda views.
- Context and chat start empty for a new authenticated space and persist locally in the browser.

## Next integration steps

1. Add Clerk user synchronization into Prisma.
2. Generate the Prisma client and connect Neon using `.env.example`.
3. Move spaces, members, invites, sources, messages, and events into database-backed storage.
4. Add the optional OpenAI organize route behind a daily quota and source hash.

The UI is designed to keep the demo path usable while those services are configured.
