"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="wrap standalone" id="main">
      <h1>Temporarily unavailable.</h1>
      <p>This page could not be loaded. Please try again in a moment.</p>
      <button className="button" onClick={retry}>
        Try again
      </button>
    </main>
  );
}
