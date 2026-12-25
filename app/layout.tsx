import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const font = Archivo({ subsets: ["latin"], variable: "--font" });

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
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
