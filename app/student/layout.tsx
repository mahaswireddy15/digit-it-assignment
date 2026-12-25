import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import type { NavItem } from "@/components/NavLinks";
import { requireRole } from "@/lib/auth";

const NAV: NavItem[] = [
  { href: "/student", label: "Dashboard", icon: "dashboard" },
  { href: "/student/courses", label: "My courses", icon: "courses", also: ["/student/materials"] },
  { href: "/student/assessments", label: "Assessments", icon: "assessments" },
  { href: "/student/projects", label: "Projects", icon: "projects" },
  { href: "/student/performance", label: "Performance", icon: "performance" },
];

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("student");
  return (
    <AppShell user={user} nav={NAV}>
      {children}
    </AppShell>
  );
}
