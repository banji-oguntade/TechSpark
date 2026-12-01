"use client";

import { useActionState } from "react";
import { resetPin, type ActionState } from "@/app/actions/adult";

const initial: ActionState = {};

export function ResetPinForm({ studentId }: { studentId: string }) {
  const [state, action, pending] = useActionState(resetPin, initial);

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={studentId} />
      <h2 className="text-lg font-semibold">Reset PIN</h2>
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
        <label className="label" htmlFor="reset-pin">
          New PIN
        </label>
        <input
          className="input"
          id="reset-pin"
          name="pin"
          required
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{4}"
          minLength={4}
          maxLength={4}
        />
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save new PIN"}
      </button>
    </form>
  );
}
