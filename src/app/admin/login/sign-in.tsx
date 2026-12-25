"use client";
import { useActionState } from "react";
import { signIn } from "../actions";
export function LoginForm() {
  const [result, submit, pending] = useActionState(signIn, {
    ok: false,
    message: "",
  });
  return (
    <form action={submit} className="form-stack">
      <label>
        Email
        <input type="email" name="email" autoComplete="username" required />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="button" disabled={pending}>
        Sign in
      </button>
      <p role="status">{result.message}</p>
    </form>
  );
}
