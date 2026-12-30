# Interview.AI · Version 2.0

Compare a résumé with a job, rehearse an interview and ask follow-up questions grounded in prior practice. The web app is in [web](web). The original Python files at the repository root remain available as the legacy Streamlit prototype.

![Guest workspace showing the résumé upload and job description form](docs/workspace.png)

## Try it

Choose **Try a sample** and **Review résumé**. Select a practice question, type or dictate an answer, then evaluate it. Start a new chat and ask what to improve from that practice. Use **Settings → Clear all workspace data** to remove saved records.

- Keyword coverage counts unique normalized job terms present in the résumé. It omits common filler words, displays up to 15 examples per group and hides the percentage without meaningful job text. It cannot predict employer decisions.
- The optional semantic comparison uses MiniLM in the browser. It averages each job chunk’s best cosine similarity against résumé chunks. Both measures are descriptive.
- Text PDFs and TXT files up to 5 MB are supported. Scanned PDFs need OCR first. Print the report to PDF from the review screen.
- Voice input depends on browser support and may send audio to the browser's speech service. Text answers always work.

## Memory and privacy

```mermaid
flowchart LR
  PDF[PDF or text] --> UI[React workspace]
  UI <--> Store[Guest local storage or Supabase with RLS]
  Store --> Search[Rank résumé chunks and past turns]
  Search --> UI
  UI --> Local[Guest Qwen on device]
  UI --> API[Authenticated Vercel function]
  API --> AI[OpenAI via AI Gateway or Groq]
```

Retrieval augments the prompt with recent conversation turns, the latest target, résumé excerpts and keyword-ranked evidence from across chats and practice. The coach can refer to previous chats without training model weights. Search uses up to 200 recent records. Older cloud records remain until deleted. Clearing memory deletes all records for the active workspace. Guest history remains on the browser when you sign in and does not merge with your account.

Guest review uses local rules. Guest chat and evaluation require a one-time Qwen 0.5B model download from Hugging Face, substantial RAM and WebAssembly. Small models may produce incomplete or invalid feedback. The app rejects invalid structured scores. For signed-in reviews the full résumé and listing go to the provider. Chat sends the current question and selected context. Avoid sensitive data.

## Development

Use Node 24. From the repository root run:

```sh
cd web
npm ci --ignore-scripts
npm test
npm run dev
npm run build
```

Vite alone runs the guest app. Use Vercel CLI with the project linked for local serverless routes. Set the Vercel project root to **web** and framework to **Vite**.

## Supabase and cloud AI

1. Create a Supabase project, run [schema.sql](web/schema.sql) once and enable email authentication. Set the Auth site URL to the production origin and allow any development redirects. The default email template uses a magic link. Code entry needs a template containing the token.
2. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in Vercel and redeploy. Only publishable keys belong in browser variables. Never supply a service role key. The SQL restricts reads, inserts and deletes to the authenticated owner.
3. The server verifies each bearer token using Supabase Auth. It defaults to OpenAI GPT‑4.1 mini through Vercel AI Gateway with OIDC. Check credit availability or configure server-only AI_GATEWAY_API_KEY. Optional server-only GROQ_API_KEY selects Llama 3.3 70B on Groq instead. Cloud calls may incur charges. Set provider spending limits before opening sign-ups to a large audience. The built-in throttle applies per running function instance.
4. Test two accounts with distinct sample résumés and check retrieval, reload, sign-out and deletion. The browser downloads only records allowed by row-level policies.

Tests cover scoring, retrieval, schema validation and unauthenticated access. CI builds the web client. Live provider and database checks require a configured project.
