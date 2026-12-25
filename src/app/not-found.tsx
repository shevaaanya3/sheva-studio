import Link from "next/link";
export default function NotFound() {
  return (
    <main className="wrap standalone" id="main">
      <p className="eyebrow mono">404 / Page missing</p>
      <h1>
        Off the <em>page.</em>
      </h1>
      <Link href="/" className="button">
        Back to home →
      </Link>
    </main>
  );
}
