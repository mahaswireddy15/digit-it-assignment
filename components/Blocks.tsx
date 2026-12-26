import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/lib/roles";
import RoleMark, { ROLE_MARK } from "./RoleMark";
import styles from "./ui.module.css";

export type Stat = { value: ReactNode; label: string; href?: string };

/** Coloured block at the top of each dashboard: a greeting and the key numbers. */
export function Welcome({ name, stats, role }: { name: string; stats: Stat[]; role: Role }) {
  return (
    <div className={styles.welcome}>
      <div className={styles.welcomeHead}>
        <RoleMark role={role} size={56} />
        <div>
          <h1>Welcome, {name}</h1>
          <p>{ROLE_MARK[role].portal}</p>
        </div>
      </div>
      <div className={styles.stats}>
        {stats.map((s) => {
          const content = (
            <>
              <strong>{s.value}</strong> <span>{s.label}</span>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className={styles.stat}>{content}</Link>
          ) : (
            <div key={s.label} className={styles.stat}>{content}</div>
          );
        })}
      </div>
    </div>
  );
}

export type CourseBlock = {
  id: number;
  code: string;
  title: string;
  detail: string;
  facts: string[];
  description?: string;
  /** Things the person still needs to do in this course, shown in red. */
  attention?: string[];
};

/** One block per course. */
export function CourseBlocks({ courses, base }: { courses: CourseBlock[]; base: string }) {
  return (
    <div className={styles.courseGrid}>
      {courses.map((c) => (
        <Link key={c.id} href={`${base}/${c.id}`} className={styles.course}>
          <span className={styles.courseCode}>{c.code}</span>
          <strong>{c.title}</strong>
          {c.description && <span className={styles.courseDescription}>{c.description}</span>}
          <span className={styles.muted}>{c.detail}</span>
          <span className={styles.courseFacts}>
            {c.facts.map((f) => (
              <span key={f}>{f}</span>
            ))}
          </span>
          {c.attention?.map((a) => (
            <span key={a} className={styles.attention}>
              {a}
            </span>
          ))}
        </Link>
      ))}
    </div>
  );
}

/** "1 quiz", "2 quizzes". Pass the plural form when adding "s" is not enough. */
export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
