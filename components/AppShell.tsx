import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/actions";
import type { User } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/roles";
import NavLinks, { type NavItem } from "./NavLinks";
import styles from "./ui.module.css";

/** Side menu and page frame for signed-in users. The account sits at the bottom of the menu. */
export default function AppShell(props: { user: User; nav: NavItem[]; children: ReactNode }) {
  const initials = props.user.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div data-role={props.user.role} className={styles.shell}>
      <aside className={styles.sidebar}>
        <span className={styles.brand}>Learning Analytics</span>
        <NavLinks items={props.nav} />
        <div className={styles.account}>
          <Link href={`/${props.user.role}/profile`} className={styles.accountLink}>
            <span className={styles.accountAvatar} aria-hidden="true">{initials}</span>
            <span className={styles.accountText}>
              <strong>{props.user.name}</strong>
              <small>{ROLE_LABEL[props.user.role]}</small>
            </span>
          </Link>
          <form action={logout}>
            <button type="submit" className={styles.accountSignOut}>Sign out</button>
          </form>
        </div>
      </aside>
      <div className={styles.content}>
        <main className={styles.main}>{props.children}</main>
      </div>
    </div>
  );
}
