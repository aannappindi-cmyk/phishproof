"use client";

import { useActionState, useState } from "react";
import { updateProfile, changePassword, joinWithCode, type FormState } from "@/app/actions";
import { createOrg, updateOrg, inviteMembers } from "@/app/team/actions";

function Status({ state }: { state: FormState }) {
  if (state.error) return <div className="notice err"><p>{state.error}</p></div>;
  if (state.ok) return <div className="notice ok"><p>{state.ok}</p></div>;
  return null;
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {});
  return (
    <form action={action}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="p-name">Full name</label>
          <input id="p-name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="p-email">Email</label>
          <input id="p-email" name="email" type="email" defaultValue={email} required autoComplete="email" />
        </div>
      </div>
      <Status state={state} />
      <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  return (
    <form action={action}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pw-cur">Current password</label>
          <input id="pw-cur" name="current" type="password" required autoComplete="current-password" />
        </div>
        <div className="field">
          <label htmlFor="pw-new">New password</label>
          <input id="pw-new" name="next" type="password" required minLength={8} autoComplete="new-password" />
          <div className="help">At least 8 characters.</div>
        </div>
      </div>
      <Status state={state} />
      <button className="btn secondary" disabled={pending}>{pending ? "Updating…" : "Change password"}</button>
    </form>
  );
}

export function JoinForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(joinWithCode, {});
  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="code">Invite code</label>
        <input id="code" name="code" placeholder="ABCD-2345" style={{ fontFamily: "var(--mono)", textTransform: "uppercase" }} />
      </div>
      <Status state={state} />
      <button className="btn secondary" disabled={pending}>{pending ? "Joining…" : "Join organization"}</button>
    </form>
  );
}

export function CreateOrgForm({ school }: { school: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createOrg, {});
  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="o-name">Organization name</label>
        <input id="o-name" name="name" required maxLength={80} placeholder="e.g. Indian Students Association" />
      </div>
      <div className="field">
        <label htmlFor="o-school">School or company</label>
        <input id="o-school" name="school" maxLength={80} defaultValue={school} placeholder="e.g. Ohio State University" />
      </div>
      <Status state={state} />
      <button className="btn" disabled={pending}>{pending ? "Creating…" : "Create organization"}</button>
    </form>
  );
}

export function OrgSettingsForm({ name, school }: { name: string; school: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateOrg, {});
  return (
    <form action={action}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="os-name">Organization name</label>
          <input id="os-name" name="name" required maxLength={80} defaultValue={name} />
        </div>
        <div className="field">
          <label htmlFor="os-school">School or company</label>
          <input id="os-school" name="school" maxLength={80} defaultValue={school} />
        </div>
      </div>
      <Status state={state} />
      <button className="btn secondary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteMembers, {});
  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="emails">Email addresses</label>
        <textarea id="emails" name="emails" style={{ minHeight: 90, fontFamily: "var(--sans)" }} placeholder="one@school.edu, two@school.edu" />
        <div className="help">Separate with commas or new lines. Up to 50 at a time.</div>
      </div>
      <Status state={state} />
      <button className="btn" disabled={pending}>{pending ? "Inviting…" : "Add invites"}</button>
    </form>
  );
}

export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="field">
      <label>{label}</label>
      <div className="copy-field">
        <input readOnly value={value} onFocus={(e) => e.target.select()} aria-label={label} />
        <button
          type="button"
          className="btn secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            } catch {
              /* clipboard unavailable: the field is selectable */
            }
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
