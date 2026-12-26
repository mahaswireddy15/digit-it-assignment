import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isRole, ROLE_LABEL, ROLES, type Role } from "@/lib/roles";
import { ROLE_MARK } from "@/components/RoleMark";
import LoginForm from "./LoginForm";
import styles from "./login.module.css";

type Props = { params: Promise<{ role: string }> };

const INTRO: Record<Role, { headline: string; text: string }> = {
  student: {
    headline: "Know which topic to study next.",
    text: "Open your course materials, take assessments and see your progress topic by topic.",
  },
  instructor: {
    headline: "Set the test. See who needs help.",
    text: "Share materials, review AI-generated questions and follow how your students perform.",
  },
  admin: {
    headline: "Keep every course running.",
    text: "Manage students, instructors and the courses that connect them.",
  },
};

// Decorative answer sheet: the filled option in each row (null = unanswered).
const ANSWERS = [1, 3, 0, 2, 2, 0, null, 1, 3, null];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { role } = await params;
  return isRole(role)
    ? {
        title: `${ROLE_LABEL[role]} sign in`,
        description: `Sign in to Learning Analytics as a ${ROLE_LABEL[role].toLowerCase()}.`,
      }
    : { title: "Not found" };
}

export default async function LoginPage({ params }: Props) {
  const { role } = await params;
  if (!isRole(role)) notFound();

  const user = await getCurrentUser();
  if (user) redirect(`/${user.role}`);

  return (
    <main className={styles.page} data-role={role}>
      <section className={styles.intro}>
        <p>
          <Link href={`/login/${role}`} className={styles.brand}>Learning Analytics</Link>
        </p>
        <div className={styles.sheet} aria-hidden="true">
          {ANSWERS.map((answer, row) => (
            <div key={row} className={styles.row}>
              <span className={styles.number}>{row + 1}</span>
              {["A", "B", "C", "D"].map((option, i) => (
                <span key={option} className={i === answer ? styles.filled : styles.bubble}>
                  {option}
                </span>
              ))}
            </div>
          ))}
        </div>
        <div>
          <h2 className={styles.headline}>{INTRO[role].headline}</h2>
          <p className={styles.introText}>{INTRO[role].text}</p>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.formWrap}>
          <nav className={styles.tabs} aria-label="Choose account type">
            {ROLES.map((r) => {
              const Icon = ROLE_MARK[r].icon;
              return (
                <Link key={r} href={`/login/${r}`} aria-current={r === role ? "page" : undefined}>
                  <Icon size={18} aria-hidden="true" />
                  {ROLE_LABEL[r]}
                </Link>
              );
            })}
          </nav>
          <h1 className={styles.title}>{ROLE_LABEL[role]} sign in</h1>
          <LoginForm key={role} role={role} />
          <p className={styles.help}>
            {role === "admin"
              ? "Admin accounts are created during system setup."
              : "Don't have an account or forgot your password? Contact your administrator."}
          </p>
        </div>
      </section>
    </main>
  );
}
