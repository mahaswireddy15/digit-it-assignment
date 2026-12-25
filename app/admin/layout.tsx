import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import type { NavItem } from "@/components/NavLinks";
import { requireRole } from "@/lib/auth";

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/users", label: "Users", icon: "users" },
  { href: "/admin/courses", label: "Courses", icon: "courses" },
];

// Layouts do not re-run on every navigation, so each page also calls requireRole.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("admin");
  return (
    <AppShell user={user} nav={NAV}>
      {children}
    </AppShell>
  );
}
