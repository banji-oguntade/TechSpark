"use client";

import { useActionState } from "react";
import { createClassroom, type ActionState } from "@/app/actions/adult";

const initial: ActionState = {};

export function CreateClassForm() {
  const [state, action, pending] = useActionState(createClassroom, initial);

  return (
    <form action={action} className="card grid gap-3">
      <h2 className="text-lg font-semibold">Create a class</h2>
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
        <label className="label" htmlFor="class-name">
          Class name
        </label>
        <input className="input" id="class-name" name="name" required minLength={2} maxLength={40} />
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Creating..." : "Create class"}
      </button>
    </form>
  );
}
