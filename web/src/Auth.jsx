import React, { useEffect, useState } from "react";
import {
  AudioLines,
  Mail,
  ArrowRight,
  LockKeyhole,
  ArrowLeft,
} from "lucide-react";
import { db } from "./service";
import "./auth.css";

export function Logo() {
  return (
    <div className="brand">
      <i>
        <AudioLines />
      </i>
      Interview<span>.AI</span>
    </div>
  );
}

function Landscape() {
  return (
    <svg
      className="landscape"
      aria-hidden="true"
      viewBox="0 0 700 510"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <radialGradient id="halo">
          <stop stopColor="#ffbd88" stopOpacity=".78" />
          <stop offset="1" stopColor="#f19391" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffefd3" />
          <stop offset="1" stopColor="#ff9077" />
        </linearGradient>
      </defs>
      <circle cx="436" cy="302" r="292" fill="url(#halo)" />
      {[122, 174, 235].map((r) => (
        <circle
          key={r}
          cx="436"
          cy="302"
          r={r}
          stroke="#ffe1c0"
          opacity=".24"
          fill="none"
        />
      ))}
      <circle cx="436" cy="302" r="95" fill="url(#sun)" />
      {Array.from({ length: 56 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 237) % 700}
          cy={(i * i * 71) % 215}
          r={(i % 3) * 0.48 + 0.35}
          fill="white"
          opacity=".62"
        />
      ))}
      {[
        "M0 212 Q136 219 251 327 T534 314 T800 257",
        "M0 349 Q165 218 337 338 T727 265",
        "M0 307 C212 350 211 525 491 353 Q647 265 740 322",
        "M0 361 Q182 323 360 432 T756 332",
        "M0 498 Q173 399 311 471 T748 374",
      ].map((d, i) => (
        <g key={d}>
          <path
            d={d + " V620H0Z"}
            fill={["#a087b9", "#745fa3", "#483b82", "#292858", "#171932"][i]}
          />
          {Array.from({ length: 24 }, (_, n) => (
            <path
              key={n}
              d={d}
              transform={"translate(0 " + n * 5 + ")"}
              fill="none"
              stroke="#ffedf3"
              strokeWidth=".8"
              opacity={0.33 - n * 0.013}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

function Google() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.09-1.92 3.27-4.75 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.05-3.71 1.05a6.6 6.6 0 0 1-6.16-4.57H2.15v2.86A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.05a6.6 6.6 0 0 1 0-4.1V7.09H2.15a11 11 0 0 0 0 9.82Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.57 10.57 0 0 0 12 1a11 11 0 0 0-9.85 6.09l3.69 2.86A6.6 6.6 0 0 1 12 5.38Z"
      />
    </svg>
  );
}

export default function Auth() {
  const register = location.pathname === "/register";
  const [email, E] = useState(""),
    [code, C] = useState(""),
    [sent, S] = useState(false),
    [busy, B] = useState(false),
    [wait, W] = useState(0);
  const [error, err] = useState(
    /error=/.test(location.search + location.hash)
      ? "Sign-in was interrupted. Please try again."
      : "",
  );
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => W(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  useEffect(() => {
    document.title = (register ? "Register" : "Sign in") + " · Interview.AI";
  }, [register]);
  async function act(kind) {
    if (!db || busy) return;
    B(true);
    err("");
    try {
      const address = email.trim().toLowerCase();
      if (kind === "google") {
        const { error } = await db.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: location.origin + "/",
            queryParams: { prompt: "select_account" },
          },
        });
        if (error) throw error;
      } else if (kind === "verify") {
        const { error } = await db.auth.verifyOtp({
          email: address,
          token: code,
          type: "email",
        });
        if (error) throw error;
      } else {
        const { error } = await db.auth.signInWithOtp({
          email: address,
          options: {
            shouldCreateUser: register,
            emailRedirectTo: location.origin + "/",
          },
        });
        if (error) throw error;
        C("");
        S(true);
        W(60);
      }
    } catch (e) {
      err(
        e.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : kind === "verify"
            ? "The code is invalid or expired. Check your latest email."
            : kind === "google"
              ? "Google sign-in is unavailable. Try email instead."
              : "Could not send a code. Check your email address and try again.",
      );
    } finally {
      B(false);
    }
  }
  return (
    <main className="gate">
      <div className="vista">
        <Logo />
        <div className="intro">
          <h2>
            Make your next <br />
            interview <strong>count.</strong>
          </h2>
          <p>
            Review your résumé, rehearse answers and get feedback tailored to
            your next role.
          </p>
        </div>
        <Landscape />
      </div>
      <div className="access">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act(sent ? "verify" : "send");
          }}
        >
          <h1>
            {sent
              ? "Check your inbox"
              : register
                ? "Create your account"
                : "Welcome back"}
          </h1>
          <p>
            {sent
              ? "Enter the one-time code sent to " + email + "."
              : register
                ? "Save your practice and pick up where you left off."
                : "Sign in to your interview workspace."}
          </p>
          <fieldset disabled={!db || busy}>
            {sent ? (
              <>
                <label>
                  Verification code
                  <input
                    className="code"
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6,10}"
                    maxLength={10}
                    value={code}
                    onChange={(e) => C(e.target.value.replace(/\D/g, ""))}
                    autoFocus
                  />
                </label>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="google"
                  onClick={() => act("google")}
                >
                  <Google />
                  Continue with Google
                </button>
                <div className="divider">or use email</div>
                <label>
                  Email address
                  <div className="email">
                    <Mail />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@gmail.com"
                      value={email}
                      onChange={(e) => E(e.target.value)}
                    />
                  </div>
                </label>
              </>
            )}
            <button className="primary">
              {busy ? "Please wait…" : sent ? "Verify code" : "Email me a code"}
              <ArrowRight />
            </button>
            {sent && (
              <div className="retry">
                <button
                  type="button"
                  onClick={() => {
                    S(false);
                    C("");
                    err("");
                  }}
                >
                  <ArrowLeft />
                  Change email
                </button>
                <button
                  type="button"
                  disabled={wait > 0}
                  onClick={() => act("send")}
                >
                  Resend{wait ? " in " + wait + "s" : ""}
                </button>
              </div>
            )}
          </fieldset>
          {(!db || error) && (
            <p role="alert">
              {!db
                ? "Authentication is awaiting Supabase setup. The workspace is locked."
                : error}
            </p>
          )}
          <div className="switch">
            {register ? "Already have an account?" : "New to Interview.AI?"}{" "}
            <a href={register ? "/signin" : "/register"}>
              {register ? "Sign in" : "Register"}
            </a>
          </div>
        </form>
        <div className="privacy">
          <LockKeyhole />
          Your saved sessions are private to your account.
        </div>
      </div>
    </main>
  );
}
