import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for does not exist.",
};

// Shown for any address that does not match a page. Links back to the sign-in page, which
// sends signed-in users to their own dashboard.
export default function NotFound() {
  return (
    <main className="home">
      <p>404</p>
      <h1>Page not found</h1>
      <p>The page you were looking for does not exist or has moved.</p>
      <Link href="/">Go to the home page</Link>
    </main>
  );
}
