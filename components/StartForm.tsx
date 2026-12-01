"use client";

import { useActionState } from "react";
import { startSession } from "@/app/training/actions";
import type { FormState } from "@/app/actions";

export default function StartForm({
  scamTypes,
  school,
  club,
  disabled,
}: {
  scamTypes: Record<string, string>;
  school: string;
  club: string;
  disabled: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(startSession, {});
  return (
    <form action={action}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="school">School</label>
          <input id="school" name="school" required maxLength={80} defaultValue={school} placeholder="e.g. Ohio State University" />
        </div>
        <div className="field">
          <label htmlFor="club">Organization</label>
          <input id="club" name="club" required maxLength={80} defaultValue={club} placeholder="e.g. Indian Students Association" />
        </div>
        <div className="field">
          <label htmlFor="focus">Focus</label>
          <select id="focus" name="focus" defaultValue="mixed">
            <option value="mixed">Mixed: a different scam type each message</option>
            {Object.entries(scamTypes).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="channel">Message types</label>
          <select id="channel" name="channel" defaultValue="mixed">
            <option value="mixed">Emails and texts</option>
            <option value="email">Emails only</option>
            <option value="text">Texts only</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="level">Difficulty</label>
          <select id="level" name="level" defaultValue="standard">
            <option value="standard">Standard: starts easy, ends hard</option>
            <option value="advanced">Advanced: subtle from the start</option>
          </select>
        </div>
      </div>
      {state.error && <div className="notice err"><p>{state.error}</p></div>}
      <button className="btn lg" type="submit" disabled={pending || disabled}>
        {pending ? "Setting up your session…" : "Start a 5-message session"}
      </button>
    </form>
  );
}
