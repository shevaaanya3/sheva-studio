import Link from "next/link";
import { backend } from "@/lib/config";
import { LoginForm } from "./sign-in";
export default function Login() {
  return (
    <section className="login">
      <p className="eyebrow mono">Editorial workspace</p>
      <h1>
        Editor access<span className="accent">.</span>
      </h1>
      {backend() ? (
        <LoginForm />
      ) : (
        <p className="notice">
          This edition uses read-only fictional data. Connect Supabase and
          provision an editor account to enable publishing.
        </p>
      )}
      <Link className="text-link" href="/">
        ← Return to portfolio
      </Link>
    </section>
  );
}
