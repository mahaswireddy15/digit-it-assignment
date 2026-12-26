import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { logout } from "@/app/actions";
import type { User } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/roles";
import MobileMenu from "./MobileMenu";
import RoleMark, { ROLE_MARK } from "./RoleMark";
import Notice from "./Notice";
import ThemeToggle from "./ThemeToggle";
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
        <MobileMenu
          brand={
            <Link href={`/${props.user.role}`} className={styles.brandRow}>
              <RoleMark role={props.user.role} size={36} />
              <span className={styles.brand}>
                Learning Analytics
                <span className={styles.portalName}>{ROLE_MARK[props.user.role].portal}</span>
              </span>
            </Link>
          }
        >
          <NavLinks items={props.nav} />
          <div className={styles.account}>
            <Link href={`/${props.user.role}/profile`} className={styles.accountLink}>
              <span className={styles.accountAvatar} aria-hidden="true">{initials}</span>
              <span className={styles.accountText}>
                <strong>{props.user.name}</strong>
                <small>{ROLE_LABEL[props.user.role]}</small>
              </span>
            </Link>
            <ThemeToggle />
            <form action={logout}>
              <button type="submit" className={styles.accountSignOut}>Sign out</button>
            </form>
          </div>
        </MobileMenu>
      </aside>
      <div className={styles.content}>
        <main className={styles.main}>
          <form action="/search" role="search" className={styles.siteSearch}>
            <label htmlFor="site-search" className={styles.srOnly}>Search the site</label>
            <input id="site-search" name="q" type="search" maxLength={100} />
            <button type="submit" className={styles.primary}>Search</button>
          </form>
          <Suspense fallback={null}>
            <Notice />
          </Suspense>
          {props.children}
        </main>
      </div>
    </div>
  );
}
