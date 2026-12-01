"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { login, signup, type FormState } from "@/app/actions";

export default function AuthForm({
  mode,
  invite,
  orgName,
  next,
  intro,
}: {
  mode: "login" | "signup";
  invite?: string;
  orgName?: string;
  next?: string;
  intro?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === "login" ? login : signup, {});
  const isSignup = mode === "signup";
  // Controlled so a failed attempt keeps what the person typed.
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const params = new URLSearchParams();
  if (invite) params.set("invite", invite);
  if (next) params.set("next", next);
  const q = params.size ? `?${params}` : "";

  return (
    <div className="auth-box">
      <h1>{isSignup ? "Create your account" : "Log in to PhishProof"}</h1>
      <p className="muted">
        {intro
          ? intro
          : orgName
          ? `You'll join ${orgName} when you ${isSignup ? "sign up" : "log in"}.`
          : isSignup
            ? "Free to start. No card required."
            : "Welcome back."}
      </p>
      <form action={action} style={{ marginTop: 24 }}>
        {invite && <input type="hidden" name="invite" value={invite} />}
        {next && <input type="hidden" name="next" value={next} />}
        {isSignup && (
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input id="name" name="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 8 : undefined}
            required
          />
          {isSignup && <div className="help">At least 8 characters.</div>}
        </div>
        {state.error && <div className="notice err"><p>{state.error}</p></div>}
        <button className="btn lg block" type="submit" disabled={pending}>
          {pending ? "One moment…" : isSignup ? "Create account" : "Log in"}
        </button>
      </form>
      <p className="small muted" style={{ marginTop: 20 }}>
        {isSignup ? (
          <>Already have an account? <Link href={`/login${q}`}>Log in</Link></>
        ) : (
          <>New to PhishProof? <Link href={`/signup${q}`}>Create an account</Link></>
        )}
      </p>
    </div>
  );
}
