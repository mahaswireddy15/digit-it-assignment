import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import type { NavItem } from "@/components/NavLinks";
import { requireRole } from "@/lib/auth";

const NAV: NavItem[] = [
  { href: "/instructor", label: "Dashboard", icon: "dashboard" },
  { href: "/instructor/courses", label: "Courses", icon: "courses", also: ["/instructor/materials"] },
  { href: "/instructor/assessments", label: "Assessments", icon: "assessments", also: ["/instructor/questions"] },
  { href: "/instructor/projects", label: "Projects", icon: "projects" },
  { href: "/instructor/reports", label: "Reports", icon: "reports", also: ["/instructor/students"] },
];

export default async function InstructorLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("instructor");
  return (
    <AppShell user={user} nav={NAV}>
      {children}
    </AppShell>
  );
}
