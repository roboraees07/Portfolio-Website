# Rio: setup guide

Rio is the chat character in the bottom-right corner of the site: a cartoon of Raees that
answers visitors' questions about him and reacts with facial expressions.

It has two parts:

- **The chat window and character** (`src/components/rio/`), built with the site.
- **A small server** (`rio-worker/`) on Cloudflare Workers. It keeps the Gemini API key
  secret and gives the AI Rio's personality and everything on the portfolio.

Both run on free plans: Google AI Studio's free Gemini tier and Cloudflare Workers' free tier.
No credit card is needed, and a free key cannot be billed.

Rio stays hidden on the live site until step 4 is done.

## 1. Get a free Gemini API key

1. Go to https://aistudio.google.com/apikey and sign in with a Google account.
2. Click **Create API key** and copy it.

Note: on the free tier, Google may use prompts and replies to improve its products.
Rio only sends what is already public on the portfolio plus the visitor's questions.

## 2. Create a free Cloudflare account

Sign up at https://dash.cloudflare.com/sign-up.

## 3. Deploy Rio's server (one time, from your computer)

```bash
npm install
npm install --prefix rio-worker
npx --prefix rio-worker wrangler login
```

Save the Gemini key on Cloudflare (it is stored encrypted, never in the code):

```bash
cd rio-worker && npx wrangler secret put GEMINI_API_KEY
```

Paste the key when asked, then go back to the project folder and deploy:

```bash
cd .. && npm run rio:deploy
```

The last lines print Rio's address, like `https://rio-chat.<your-subdomain>.workers.dev`.
Check it by opening `<that address>/health`, which should show `ok`.

## 4. Turn Rio on for the website

On GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**

- Name: `RIO_API_URL`
- Value: the address from step 3 (no trailing slash)

Then re-run the **Deploy to GitHub Pages** workflow (Actions tab), or push any change.

For local testing, put the same line in a `.env.local` file:

```
VITE_RIO_API_URL=https://rio-chat.<your-subdomain>.workers.dev
```

## 5. Optional: keep Rio up to date automatically

Rio's knowledge is generated from `src/data/` each time the server is deployed.
To redeploy automatically whenever you edit your data, add two repository **secrets**:

- `CLOUDFLARE_API_TOKEN`: create at https://dash.cloudflare.com/profile/api-tokens
  with the **Edit Cloudflare Workers** template.
- `CLOUDFLARE_ACCOUNT_ID`: shown on the Workers & Pages overview page.

The **Deploy Rio chat server** workflow then runs on every push that changes `src/data/`.
Without these secrets, run `npm run rio:deploy` yourself after editing your data.

## Changing Rio

| What | Where |
|---|---|
| Personality, rules, reactions | `rio-worker/src/prompt.js` |
| Gemini model | `GEMINI_MODEL` in `rio-worker/wrangler.toml` |
| Messages per visitor per minute | `[ratelimits]` in `rio-worker/wrangler.toml` |
| Sites allowed to use Rio | `ALLOWED_ORIGINS` in `rio-worker/wrangler.toml` |
| Look and expressions | `src/components/rio/RioAvatar.tsx`, `emotions.ts` |
| Suggested questions | `SUGGESTIONS` in `src/components/rio/RioChatPanel.tsx` |

If you move the site to a custom domain, add it to `ALLOWED_ORIGINS` and redeploy.

## Limits of the free tier

Google's free Gemini tier allows a limited number of requests per minute and per day.
If many visitors chat at once, Rio politely asks them to try again in a minute.
Current limits: https://ai.google.dev/gemini-api/docs/rate-limits
