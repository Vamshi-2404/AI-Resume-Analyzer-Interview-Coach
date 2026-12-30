import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  FileText,
  MessagesSquare,
  Mic,
  ChartNoAxesColumn,
  Settings,
  ArrowRight,
  UploadCloud,
  Sparkles,
  Plus,
  Send,
  Trash2,
  Lock,
  AudioLines,
  Printer,
  Volume2,
  BriefcaseBusiness,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { analyze, coverage, schemas, valid, retrieve } from "./core";
import { db, ask, extract } from "./service";
import "./style.css";
const sections = [
  "Résumé review",
  "Coach chat",
  "Mock interview",
  "Progress",
  "Settings",
];
const icons = [FileText, MessagesSquare, Mic, ChartNoAxesColumn, Settings];
const guestKey = "coach-v2-guest";
function Root() {
  const [session, set] = useState(db ? undefined : null);
  useEffect(() => {
    if (!db) return;
    const listener = db.auth.onAuthStateChange((_, s) => set(s));
    return () => listener.data.subscription.unsubscribe();
  }, []);
  return session === undefined ? (
    "Loading…"
  ) : (
    <App key={session?.user.id || "guest"} session={session} />
  );
}
function App({ session }) {
  const [events, update] = useState([]),
    [page, go] = useState(0),
    [busy, setBusy] = useState(""),
    [note, say] = useState(""),
    [ready, loaded] = useState(false);
  const [resume, R] = useState(""),
    [job, J] = useState(""),
    [role, T] = useState(""),
    [editing, edit] = useState(true),
    [semantic, S] = useState(false);
  const [thread, start] = useState(crypto.randomUUID()),
    [query, Q] = useState(""),
    [question, K] = useState(""),
    [response, A] = useState(""),
    [listening, L] = useState(false);
  const [email, E] = useState(""),
    [otp, O] = useState(""),
    [sent, sentCode] = useState(false);
  const profile = events.find((e) => e.kind === "profile")?.body,
    chats = events.filter((e) => e.kind === "chat"),
    turns = chats.filter((e) => e.body.thread === thread).reverse(),
    scores = events.filter((e) => e.kind === "practice");
  const threads = [...new Set(chats.map((e) => e.body.thread))];
  const run = async (label, fn) => {
    if (busy) return;
    setBusy(label);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message || "Something went wrong. Please retry.");
    } finally {
      setBusy("");
    }
  };
  function fill(p) {
    R(p.resume);
    J(p.job);
    T(p.role);
    K(p.questions[0]);
  }
  useEffect(() => {
    run("Opening workspace", async () => {
      let rows;
      if (session) {
        const { data, error } = await db
          .from("coach_events")
          .select("id,kind,created_at,body")
          .order("created_at", { ascending: false })
          .limit(200);
        if (error)
          throw Error(
            "Unable to load private history. Check Supabase configuration and reload.",
          );
        rows = data;
      } else rows = JSON.parse(localStorage.getItem(guestKey) || "[]");
      rows = rows.filter(valid);
      update(rows);
      const p = rows.find((e) => e.kind === "profile");
      if (p) {
        fill(p.body);
        edit(false);
      }
      loaded(true);
    });
  }, []);
  async function save(kind, body) {
    if (!ready) throw Error("History is unavailable. Reload before saving.");
    const row = { kind, body: schemas[kind].parse(body) };
    let item = {
      ...row,
      created_at: new Date().toISOString(),
      id: crypto.randomUUID(),
    };
    if (session) {
      const { data, error } = await db
        .from("coach_events")
        .insert(row)
        .select("id,created_at")
        .single();
      if (error)
        throw Error("Could not save to Supabase. Retry before leaving.");
      Object.assign(item, data);
    }
    const rows = [item, ...events].slice(0, 200);
    if (!session) localStorage.setItem(guestKey, JSON.stringify(rows));
    update(rows);
  }
  function review() {
    run("Reviewing résumé", async () => {
      if (resume.trim().length < 40 || resume.length > 12000 || !role.trim())
        throw Error(
          "Enter a target role and 40–12,000 characters of résumé text.",
        );
      const sim =
        semantic && job.trim()
          ? await (await import("./model")).similarity(resume, job)
          : null;
      let data = analyze(resume, role.trim(), job, sim);
      if (session)
        try {
          Object.assign(
            data,
            await ask("profile", { role, resume, job }, session),
          );
        } catch {
          say(
            "AI unavailable. Showing local keyword results and practice prompts.",
          );
        }
      await save("profile", data);
      fill(data);
      A("");
      edit(false);
    });
  }
  function chat() {
    run("Thinking", async () => {
      const context = retrieve(events, query, thread);
      const answer = await ask("chat", { question: query, context }, session);
      await save("chat", { thread, question: query, answer });
      Q("");
    });
  }
  function evaluate() {
    run("Evaluating answer", async () => {
      const input = { role: profile?.role || role, question, response };
      if (!input.role.trim() || !question.trim() || !response.trim())
        throw Error("Enter a role, question and answer.");
      await save("practice", {
        ...input,
        ...(await ask("practice", input, session)),
      });
    });
  }
  function dictate() {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech)
      return say("Voice input requires a browser with speech recognition.");
    if (
      !confirm(
        "Your browser may send audio to its speech service. Start dictation?",
      )
    )
      return;
    const mic = new Speech();
    mic.onresult = (e) =>
      A((a) => (a + " " + e.results[0][0].transcript).trim().slice(0, 5000));
    mic.onerror = () =>
      say("Microphone unavailable. Type your answer or check permissions.");
    mic.onend = () => L(false);
    mic.start();
    L(true);
  }
  function clear() {
    run("Clearing history", async () => {
      if (
        !confirm(
          "Delete all saved résumés, practice and chats for this workspace?",
        )
      )
        return;
      if (session) {
        const { error } = await db
          .from("coach_events")
          .delete()
          .eq("owner_id", session.user.id);
        if (error) throw error;
      } else localStorage.removeItem(guestKey);
      location.reload();
    });
  }
  function login() {
    run("Connecting", async () => {
      const { error } = sent
        ? await db.auth.verifyOtp({ email, token: otp.trim(), type: "email" })
        : await db.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: location.origin },
          });
      if (error) throw error;
      sentCode(true);
      say("Check your email for a sign-in link or code.");
    });
  }
  const sample = () => {
    T("Product designer");
    R(
      "Maya Chen • Product designer\nLed user research and usability testing for a mobile banking app. Built a design system in Figma with engineering. Reduced onboarding time by 28% through prototyping and weekly customer interviews.",
    );
    J(
      "Product designer with experience in Figma, user research, accessibility, prototyping, usability testing and design systems. Collaborate with engineering on mobile onboarding.",
    );
  };
  const nav = (i) => {
    go(i);
    say("");
    window.scrollTo(0, 0);
  };
  const score = profile ? coverage(profile) : null;
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <i>
            <Layers />
          </i>
          Interview<span>.AI</span>
        </div>
        <small>Workspace</small>
        <nav>
          {sections.map((s, i) => {
            const Icon = icons[i];
            return (
              <button
                key={s}
                title={s}
                aria-label={s}
                className={page === i ? "selected" : ""}
                onClick={() => nav(i)}
              >
                <Icon />
                <span>{s}</span>
              </button>
            );
          })}
        </nav>
        <div className="account">
          <ShieldCheck />
          <div>
            <b>{session ? "Private account" : "Guest workspace"}</b>
            <br />
            {session ? "Synced with Supabase" : "Saved in this browser"}
          </div>
        </div>
      </aside>
      <main>
        <header>
          <b>{sections[page]}</b>
          <button className="pill" onClick={() => nav(4)}>
            <Lock />
            {session ? "Cloud memory" : "Device memory"}
          </button>
        </header>
        <article>
          {note && <p role="alert">{note}</p>}
          {busy && <p role="status">{busy}…</p>}
          <fieldset disabled={!!busy}>
            {page === 0 && editing && (
              <>
                <div className="hero">
                  <div>
                    <small>Résumé review</small>
                    <h1>How well do you match?</h1>
                    <p>
                      Compare your résumé with a job and get a tailored practice
                      plan.
                    </p>
                  </div>
                  <div className="art">
                    <i>
                      <FileText />
                    </i>
                    <Sparkles />
                    <Sparkles />
                  </div>
                </div>
                <div className="grid">
                  <section>
                    <h2>
                      <i>
                        <FileText />
                      </i>
                      Your résumé
                    </h2>
                    <label className="upload">
                      <UploadCloud />
                      <b>Choose a file</b>PDF or TXT · Up to 5 MB
                      <input
                        type="file"
                        accept=".pdf,.txt"
                        onChange={(e) => {
                          const f = e.target.files[0];
                          if (f)
                            run("Reading document", async () =>
                              R(await extract(f)),
                            );
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <label>
                      Résumé text
                      <textarea
                        maxLength={12000}
                        value={resume}
                        onChange={(e) => R(e.target.value)}
                        placeholder="Or paste your résumé here…"
                      />
                    </label>
                  </section>
                  <section>
                    <h2>
                      <i>
                        <BriefcaseBusiness />
                      </i>
                      Target job
                    </h2>
                    <label>
                      Role
                      <input
                        maxLength={120}
                        value={role}
                        onChange={(e) => T(e.target.value)}
                        placeholder="e.g. Product designer"
                      />
                    </label>
                    <label>
                      Job description <em>Optional</em>
                      <textarea
                        className="job"
                        maxLength={5000}
                        value={job}
                        onChange={(e) => J(e.target.value)}
                        placeholder="Paste the job listing to compare keywords and identify gaps…"
                      />
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={semantic}
                        onChange={(e) => S(e.target.checked)}
                      />
                      Semantic match · Download MiniLM (23 MB)
                    </label>
                  </section>
                </div>
                <div className="actions">
                  <button className="link" onClick={sample}>
                    <Sparkles />
                    Try a sample
                  </button>
                  {profile && (
                    <button
                      onClick={() => {
                        fill(profile);
                        edit(false);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                  <button className="primary" onClick={review}>
                    Review résumé <ArrowRight />
                  </button>
                </div>
              </>
            )}
            {page === 0 && !editing && profile && (
              <>
                <div className="actions">
                  <h1>{profile.role}</h1>
                  <button onClick={() => edit(true)}>Edit inputs</button>
                  <button onClick={() => window.print()}>
                    <Printer />
                    Save PDF
                  </button>
                </div>
                <section>
                  <h2>
                    {score === null
                      ? "Add a job description for keyword coverage"
                      : score + "% keyword coverage"}
                  </h2>
                  {score !== null && <progress max="100" value={score} />}
                  <p>
                    Estimate based on unique terms in the listing. Employers may
                    score differently.
                  </p>
                  {profile.similarity !== null && (
                    <h3>{profile.similarity}% semantic similarity</h3>
                  )}
                  {["matched", "missing"].map((k, i) => (
                    <div key={k}>
                      <h3>{i ? "Terms to review" : "Matching terms"}</h3>
                      {profile[k].map((t) => (
                        <span className="tag" key={t}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ))}
                  <h3>Next steps</h3>
                  {profile.tips.map((t) => (
                    <p key={t}>{t}</p>
                  ))}
                </section>
                <section>
                  <h2>Practice questions</h2>
                  {profile.questions.map((t) => (
                    <button
                      className="row"
                      key={t}
                      onClick={() => {
                        K(t);
                        A("");
                        nav(2);
                      }}
                    >
                      {t}
                      <ArrowUpRight />
                    </button>
                  ))}
                </section>
              </>
            )}
            {page === 1 && (
              <>
                <div className="actions">
                  <h1>Coach chat</h1>
                  <button
                    onClick={() => {
                      start(crypto.randomUUID());
                      Q("");
                    }}
                  >
                    <Plus />
                    New chat
                  </button>
                </div>
                {threads.length > 0 && (
                  <select
                    aria-label="Conversation"
                    value={thread}
                    onChange={(e) => start(e.target.value)}
                  >
                    <option value="">Choose a conversation</option>
                    {!threads.includes(thread) && (
                      <option value={thread}>New chat</option>
                    )}
                    {threads.map((id) => (
                      <option key={id} value={id}>
                        {chats
                          .findLast((e) => e.body.thread === id)
                          .body.question.slice(0, 60)}
                      </option>
                    ))}
                  </select>
                )}
                <section>
                  {!turns.length && (
                    <>
                      <h2>
                        <Sparkles />
                        What would you like to practice?
                      </h2>
                      <p>
                        I can draw on your latest résumé, earlier conversations
                        and interview feedback.
                      </p>
                      <button
                        className="link"
                        onClick={() =>
                          Q(
                            "Based on my past chats and résumé, what should I practice next?",
                          )
                        }
                      >
                        Suggest my next practice topic <ArrowRight />
                      </button>
                    </>
                  )}
                  {turns.map(({ id, body: b }) => (
                    <div key={id}>
                      <p className="bubble">{b.question}</p>
                      <p>{b.answer}</p>
                    </div>
                  ))}
                  <textarea
                    aria-label="Message"
                    maxLength={4000}
                    placeholder="Ask your coach…"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                  <button
                    className="primary"
                    disabled={!query.trim() || !thread}
                    onClick={chat}
                  >
                    <Send />
                    Send
                  </button>
                </section>
              </>
            )}
            {page === 2 && (
              <>
                <h1>Mock interview</h1>
                <section>
                  {profile ? (
                    <h2>{profile.role}</h2>
                  ) : (
                    <label>
                      Role
                      <input value={role} onChange={(e) => T(e.target.value)} />
                    </label>
                  )}
                  <label>
                    Interview question
                    <textarea
                      maxLength={1200}
                      value={question}
                      onChange={(e) => K(e.target.value)}
                    />
                  </label>
                  <button
                    onClick={() =>
                      window.speechSynthesis?.speak(
                        new SpeechSynthesisUtterance(question),
                      )
                    }
                  >
                    <Volume2 />
                    Read aloud
                  </button>
                  <label>
                    Your answer
                    <textarea
                      maxLength={5000}
                      value={response}
                      onChange={(e) => A(e.target.value)}
                    />
                  </label>
                  <div className="actions">
                    <button disabled={listening} onClick={dictate}>
                      <AudioLines />
                      {listening ? "Listening…" : "Dictate"}
                    </button>
                    <button className="primary" onClick={evaluate}>
                      Evaluate answer
                    </button>
                  </div>
                </section>
                {scores[0]?.body.question === question &&
                  scores[0].body.response === response && (
                    <Feedback data={scores[0].body} />
                  )}
              </>
            )}
            {page === 3 && (
              <>
                <h1>Practice history</h1>
                <section>
                  <h2>{scores.length} answers reviewed</h2>
                  {scores.length ? (
                    <>
                      <p>
                        Average score ·{" "}
                        {(
                          scores.reduce((a, e) => a + e.body.score, 0) /
                          scores.length
                        ).toFixed(1)}{" "}
                        / 10
                      </p>
                      <div className="chart">
                        {scores
                          .slice(0, 20)
                          .reverse()
                          .map((e) => (
                            <div
                              title={e.body.score + "/10"}
                              key={e.id}
                              style={{ height: 5 + e.body.score * 9 + "%" }}
                            />
                          ))}
                      </div>
                    </>
                  ) : (
                    <button onClick={() => nav(2)}>
                      Start a mock interview <ArrowRight />
                    </button>
                  )}
                </section>
                {scores.map((e) => (
                  <Feedback key={e.id} data={e.body} date={e.created_at} />
                ))}
              </>
            )}
            {page === 4 && (
              <>
                <h1>Settings</h1>
                <section>
                  <h2>Memory & privacy</h2>
                  {session ? (
                    <>
                      <p>{session.user.email}</p>
                      <button onClick={() => db.auth.signOut()}>
                        Sign out
                      </button>
                    </>
                  ) : db ? (
                    <>
                      <label>
                        Email
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => E(e.target.value)}
                        />
                      </label>
                      {sent && (
                        <label>
                          Verification code
                          <input
                            value={otp}
                            onChange={(e) => O(e.target.value)}
                          />
                        </label>
                      )}
                      <button onClick={login}>
                        {sent ? "Verify code" : "Email me a sign-in link"}
                      </button>
                    </>
                  ) : (
                    <p>
                      Supabase is not configured on this deployment. Cloud
                      sign-in is unavailable.
                    </p>
                  )}
                  <p>
                    Guest records stay in this browser, separate from signed-in
                    records. The coach searches the latest 200 records. New
                    chats share this memory.
                  </p>
                  <button onClick={clear}>
                    <Trash2 />
                    Clear all workspace data
                  </button>
                </section>
              </>
            )}
            <footer>
              <Lock />
              {session
                ? "Reviews, practice and chats are saved in Supabase. Relevant text goes to the configured AI provider via Vercel or Groq. Remove sensitive details first."
                : "Guest data stays in this browser. Chat and answer evaluation use an optional local AI download. Clear data on shared devices."}
            </footer>
          </fieldset>
        </article>
      </main>
    </div>
  );
}
function Feedback({ data: b, date }) {
  return (
    <section>
      <h2>
        {b.role} · {b.score}/10
      </h2>
      {date && new Date(date).toLocaleDateString()}
      <h3>{b.question}</h3>
      <p>{b.response}</p>
      <h3>Feedback</h3>
      <p>{b.feedback}</p>
      <h3>Example answer</h3>
      <p>{b.example}</p>
    </section>
  );
}
createRoot(document.getElementById("root")).render(<Root />);
