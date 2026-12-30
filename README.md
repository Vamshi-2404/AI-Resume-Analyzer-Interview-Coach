# Interview.AI 2.1

A private interview workspace with résumé review, chat grounded in saved records, and role-specific practice. The Vercel application is in [web](web). The original Streamlit prototype at the repository root is separate.

![Sign-in screen with Google and email options](docs/sign-in.png)

## Account access

Visit **/register** to create an account or **/signin** to return. Choose Google or request an email code. Email sign-in disables automatic account creation. Google handles new and returning users through a shared OAuth flow. The two methods are alternatives. A Gmail address also works with email codes.

The app verifies the Supabase identity and confirmed email before loading the workspace. A deployment without Supabase configuration stays locked. Previous guest history is never silently imported from a shared browser.

![Signed-in workspace with sample data](docs/workspace.png)

## Deployment checklist

1. Use the **web** root in Vercel. Use Node 24, Vite, and the included vercel.json. Set the production origin in **Supabase → Authentication → URL Configuration** as Site URL and add the exact redirect URL including the trailing slash. For local testing allow http://localhost:5173/ separately.
2. Run [schema.sql](web/schema.sql) once on a new Supabase database. It creates coach_events with explicit grants and per-user row-level security. Never disable RLS for debugging.
3. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for build and runtime on Vercel. Use only a publishable key here. Keep all secret and service-role keys out of the client.
4. Enable email signups and email confirmations in Supabase. In **Authentication → Email Templates** set **both** Confirm signup and Magic link or OTP to the [code template](web/templates/otp.html). Configure a verified transactional SMTP sender for external recipients. Supabase’s default sender restricts recipients and has low rate limits. See [email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless).
5. Create a Google OAuth web client using your app origin and the callback URL shown in Supabase, normally https://PROJECT_REF.supabase.co/auth/v1/callback. Add the Google client ID and secret in **Supabase → Authentication → Providers → Google**, then enable the provider. Keep the client secret in Supabase only. Add test users if Google consent is in testing mode. See [Google setup](https://supabase.com/docs/guides/auth/social-login/auth-google).
6. The server checks the Supabase bearer token before using OpenAI GPT‑4.1 mini through AI Gateway with Vercel OIDC. Check available credits or configure server-only AI_GATEWAY_API_KEY. Optionally set server-only GROQ_API_KEY to use Groq instead. Configure spending limits before opening registration. The throttle applies per running function instance.
7. Redeploy after setting environment variables. Register two test users, save a sample review and chat on one, and check that the other has an empty workspace. Sign back in to the first account on another browser. Test both email code and Google, then remove the test data in Settings.

## Memory and privacy

```mermaid
flowchart LR
  Auth[Supabase Auth] --> UI[React workspace]
  UI <--> Store[Supabase PostgreSQL with RLS]
  Store --> Search[Rank résumé excerpts and chat turns]
  Search --> UI
  UI --> API[Authenticated Vercel function]
  API --> AI[OpenAI through AI Gateway or Groq]
```

The coach retrieves recent turns, résumé chunks and relevant prior conversations or practice feedback from up to 200 recent records. This is retrieval at prompt time. It does not train model weights. Older records remain until deleted. Settings clears all cloud records for the active account.

The PDF is parsed in the browser. Reviews send extracted text and the listing to the AI provider. Chat sends the current question and selected context. Voice recognition may send audio to your browser's speech service. Avoid sensitive information.

Keyword coverage compares unique normalized job terms and hides the percentage without meaningful job text. The optional MiniLM comparison downloads model files and averages each job chunk’s best cosine similarity against résumé chunks in the browser. These measures do not predict an employer's decisions.

## Development

From the repository root run

```sh
cd web
npm ci --ignore-scripts
npm test
npm run build
npm run dev
```

Vite needs the two public Supabase variables in web/.env.local. Use a linked Vercel development server to include the AI route. Tests cover scoring, retrieval, validation, anonymous requests and PostgreSQL row isolation. The database test uses PGlite and a simulated auth.uid() in an isolated database.
