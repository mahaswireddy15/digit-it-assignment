import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import BackToTop from "@/components/BackToTop";
import CookieBanner from "@/components/CookieBanner";
import "./globals.css";

const font = Archivo({ subsets: ["latin"], variable: "--font" });

const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.dataset.theme="dark";}}catch(e){}})();`;

export const metadata: Metadata = {
  title: { default: "Learning Analytics", template: "%s | Learning Analytics" },
  description: "Courses, assessments and topic-wise performance in one place.",
};

export const viewport: Viewport = {
  themeColor: "#1F4FBF",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <head>
        {/* Applies the saved or device theme before the page paints, so there is no flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <CookieBanner />
        <BackToTop />
      </body>
    </html>
  );
}
