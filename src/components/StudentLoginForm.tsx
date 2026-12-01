"use client";

import { useActionState } from "react";
import { studentLogin, type StudentLoginState } from "@/app/actions/student";

const initial: StudentLoginState = { code: "", username: "" };

export function StudentLoginForm() {
  const [state, action, pending] = useActionState(studentLogin, initial);
  const code = state.code ?? "";
  const username = state.username ?? "";

  return (
    <form action={action} className="grid gap-3">
      {state.error ? (
        <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad" role="alert" data-testid="login-error">
          {state.error}
        </p>
      ) : null}
      <div>
        <label className="label" htmlFor="login-code">
          Class code
        </label>
        <input
          key={`code-${state.error ?? "ok"}-${code}`}
          className="input font-mono uppercase"
          id="login-code"
          name="code"
          required
          autoCapitalize="characters"
          autoCorrect="off"
          defaultValue={code}
          data-testid="login-code"
        />
      </div>
      <div>
        <label className="label" htmlFor="login-username">
          Username
        </label>
        <input
          key={`user-${state.error ?? "ok"}-${username}`}
          className="input"
          id="login-username"
          name="username"
          required
          autoCapitalize="none"
          autoCorrect="off"
          defaultValue={username}
          data-testid="login-username"
        />
      </div>
      <div>
        <label className="label" htmlFor="login-pin">
          PIN
        </label>
        <input
          className="input"
          id="login-pin"
          name="pin"
          required
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{4}"
          minLength={4}
          maxLength={4}
          data-testid="login-pin"
        />
      </div>
      <button className="btn btn-spark" type="submit" disabled={pending} data-testid="student-login">
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
