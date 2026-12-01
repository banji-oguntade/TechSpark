"use client";

import { useActionState } from "react";
import { addStudent, type ActionState } from "@/app/actions/adult";
import { Avatar } from "@/components/Avatar";
import { AVATAR_KEYS } from "@/lib/avatars";

const initial: ActionState = {};

export function AddStudentForm({ classroomId }: { classroomId: string }) {
  const [state, action, pending] = useActionState(addStudent, initial);

  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="classroomId" value={classroomId} />
      <p className="text-sm text-muted">Use a nickname rather than a full name.</p>
      {state.error ? (
        <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p className="rounded-lg bg-good-soft px-3 py-2 text-sm text-good" role="status">
          {state.message}
        </p>
      ) : null}
      <div>
        <label className="label" htmlFor={`nickname-${classroomId}`}>
          Nickname
        </label>
        <input className="input" id={`nickname-${classroomId}`} name="nickname" required maxLength={30} data-testid="student-nickname" />
      </div>
      <div>
        <label className="label" htmlFor={`username-${classroomId}`}>
          Username
        </label>
        <input
          className="input"
          id={`username-${classroomId}`}
          name="username"
          required
          minLength={3}
          maxLength={20}
          pattern="[a-z0-9_]{3,20}"
          autoCapitalize="none"
          autoCorrect="off"
          data-testid="student-username"
        />
        <p className="mt-1 text-xs text-muted">3 to 20 letters, numbers, or underscores.</p>
      </div>
      <div>
        <label className="label" htmlFor={`pin-${classroomId}`}>
          PIN
        </label>
        <input
          className="input"
          id={`pin-${classroomId}`}
          name="pin"
          required
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{4}"
          minLength={4}
          maxLength={4}
          data-testid="student-pin"
        />
      </div>
      <fieldset>
        <legend className="label">Avatar</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {AVATAR_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-2 rounded-lg border border-line px-2 py-2 text-sm capitalize">
              <input type="radio" name="avatar" value={key} defaultChecked={key === "spark"} required />
              <Avatar nickname={key} avatar={key} size={28} />
              {key}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-start gap-2 text-sm">
        <input className="mt-1" type="checkbox" name="consent" data-testid="student-consent" />
        <span>I consent to TechSpark storing this child&apos;s nickname, username, PIN, and lesson progress.</span>
      </label>
      <button className="btn btn-spark" type="submit" disabled={pending} data-testid="add-student-submit">
        {pending ? "Adding..." : "Add student"}
      </button>
    </form>
  );
}
