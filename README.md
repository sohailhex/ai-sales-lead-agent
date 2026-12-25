# AI Sales Lead Agent

A website chat agent that answers questions, qualifies sales leads, scores them and drafts a follow-up email for a person to approve. Demo business: **BrightPath**, a fictional marketing agency.

![Chat](docs/chat.png)

## Features

- Streaming chat that answers from company documents (RAG)
- Collects name, email, company, need, budget and timeline
- Explainable lead score from fixed rules (hot, warm, cold)
- Email drafts written by AI, edited and approved by a person
- Password-protected dashboard with chat history
- Manual follow-up draft for leads who have not replied

![Lead page](docs/lead.png)

*Screenshots were taken in test mode, with scripted replies.*

## How it works

    Visitor chats -> agent qualifies -> code scores the lead -> agent drafts email
                  -> you approve -> email is sent -> dashboard updates

The agent has three tools: `searchDocs`, `saveLead` and `draftEmail`. It has no tool that can send email.

**Stack:** Next.js, TypeScript, Vercel AI SDK, Gemini, Postgres with pgvector (Supabase, or PGlite locally), Zod, Resend.

## Run it on your computer

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:3000 for the chat and http://localhost:3000/dashboard for the leads.

- **Real AI:** add `GOOGLE_GENERATIVE_AI_API_KEY` to `.env.local` ([get a key](https://aistudio.google.com/apikey)).
- **No key yet:** set `MOCK_AI=1`. Replies are scripted. To create a lead, send:
  `name: Sara, email: sara@example.com, company: Acme, need: more traffic, service: seo, budget: 1000, weeks: 3`

## Deploy (Vercel + Supabase)

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Import the GitHub repository in Vercel.
3. Add `DATABASE_URL` (Supabase transaction pooler string), `GOOGLE_GENERATIVE_AI_API_KEY` and `DASHBOARD_PASSWORD`.
4. Set a spending limit with your AI provider.

If you edit `data/docs`, run `npm run ingest` (with `DATABASE_URL` in `.env.local` for the deployed database). Run it again after adding or changing your API key.

## Email safety

Without `RESEND_API_KEY`, sending is simulated. With a key, set `EMAIL_TEST_RECIPIENT` to your own address. Real leads only receive email when `ALLOW_REAL_EMAILS=true`.

## Tests

```bash
npm test
npm run typecheck
```

Tests cover scoring rules, document search, the lead and draft flow (with the fake AI), and double-send protection. They do not measure the real model's answer quality. Use `tests/agent-questions.md` for that.

## Customise for a client

| Change | File |
| --- | --- |
| Company knowledge | `data/docs/` |
| Agent behaviour and tone | `lib/ai/prompts.ts` |
| Scoring rules | `lib/scoring.ts` |
| AI provider or model | `lib/ai/model.ts` |

## Limits of this version

One company, one shared dashboard password, in-memory rate limiting, and no CRM, calendar or automatic scheduling.
