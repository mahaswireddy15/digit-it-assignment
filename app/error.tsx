"use client";

export default function ErrorPage() {
  return (
    <main className="home">
      <h1>Something went wrong</h1>
      <p>Your last change may not have been saved. Reload the page to try again.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload page
      </button>
    </main>
  );
}
