# Quick Message API (Cloudflare Worker)

Receives the Quick Message form, validates it, drops bots, and emails it to your inbox through Resend with the visitor as Reply-To.

## Request

`POST` JSON to the Worker URL:

```json
{ "name": "Ada", "email": "ada@example.com", "message": "Hello!", "website": "" }
```

`website` is the honeypot: the form keeps it hidden and empty. A filled value is silently dropped.

| Status | Body | Meaning |
|---|---|---|
| 200 | `{ "ok": true }` | Sent (or honeypot hit) |
| 400 | `{ "ok": false, "error": "validation", "fields": { "email": "..." } }` | Field errors, show them next to the inputs |
| 403 | `error: "origin"` | Origin is not in `ALLOWED_ORIGINS` |
| 413 / 415 | `too_large` / `content_type` | Bad request shape |
| 429 | `rate_limited` | Only if the rate limit binding is enabled |
| 500 | `not_configured` | A secret or variable is missing |
| 502 | `delivery_failed` | Resend rejected or was unreachable |

## Setup

1. Create a free Resend account, create an API key. For testing you can send from `onboarding@resend.dev`; for real use, verify your own domain in Resend and set `FROM_EMAIL` to an address on it.
2. Edit `wrangler.toml`: `TO_EMAIL`, `FROM_EMAIL`, `ALLOWED_ORIGINS` (your GitHub Pages origin, no trailing slash).
3. Store the key as a secret (never in code or in `wrangler.toml`):
   ```
   npx wrangler secret put RESEND_API_KEY
   ```
4. Deploy: `npx wrangler deploy`. Wrangler prints the Worker URL.
5. Put that URL in the frontend's single config value (added with the frontend step).

## Test before trusting it

```
curl -i -X POST "$WORKER_URL" \
  -H "Origin: https://YOUR-USERNAME.github.io" -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"you@example.com","message":"Hello from curl","website":""}'
```

A `200` plus an email arriving with the right Reply-To confirms delivery. This code has not been run against Resend or deployed yet.

## Notes

- Server-side checks: JSON only, 16 KB cap, name 1-80, email format, message 10-4000, newline stripping in header fields, HTML-escaped email body.
- Spam protection here is the honeypot, the origin allow-list and the optional rate limit. Add Cloudflare Turnstile later if bots get through.


## Ask Jampol AI endpoint

The same Worker also serves the portfolio chatbot at `POST /chat`. It uses the Gemini API; the API key stays in a Cloudflare Worker secret and is never sent to GitHub Pages.

1. Create a Gemini API key in Google AI Studio and confirm your project has free-tier access for the selected model.
2. From `quick-message-worker/`, save it as a Worker secret:
   ```sh
   npx wrangler secret put GEMINI_API_KEY
   ```
3. Deploy the updated Worker:
   ```sh
   npx wrangler deploy
   ```
4. The frontend calls `https://quick-message.jpldeleon-paul.workers.dev/chat`.

The chatbot is portfolio-only. Its verified profile instructions are maintained in `src/index.mjs` under `CHAT_INSTRUCTIONS`. Update that profile text when the portfolio facts change.

The endpoint accepts a JSON body with `message` (up to 1,500 characters) and up to 10 previous `history` messages. It caps request size and model output, keeps the API key server-side, validates the allowed origin, and returns a concise error code for failed requests. The existing Quick Message email endpoint remains at the Worker root and is unchanged.

For local testing, send a POST to `$WORKER_URL/chat` with an Origin header of `https://jpldeleon.github.io` and JSON such as:
```json
{"message":"What are your strongest skills?","history":[]}
```
