"use client";

import { BarChart3, BookOpen, ClipboardList, FileText, FolderKanban, LayoutDashboard, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./ui.module.css";

const ICONS = {
  dashboard: LayoutDashboard,
  courses: BookOpen,
  assessments: ClipboardList,
  performance: BarChart3,
  reports: FileText,
  users: Users,
  projects: FolderKanban,
  profile: UserRound,
};

export type NavItem = {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  /** Other addresses that belong to this item, such as a course's materials. */
  also?: string[];
};

/** The first item is the role's dashboard, so it is current only on an exact match. */
export default function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className={styles.nav} aria-label="Main">
      {items.map(({ href, label, icon, also = [] }, i) => {
        const Icon = ICONS[icon];
        const current =
          path === href || (i > 0 && [href, ...also].some((prefix) => path.startsWith(`${prefix}/`)));
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}>
            <Icon size={20} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
