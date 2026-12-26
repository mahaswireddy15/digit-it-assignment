import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { formatDate } from "@/lib/dates";
import { projectStatus, studentProjects } from "@/lib/projects";
import { requireStudent } from "@/lib/student";

export const metadata: Metadata = { title: "Projects", description: "Your projects, with due dates and submission status." };

export default async function StudentProjects() {
  const user = await requireStudent();
  const projects = await studentProjects(user.id);
  return (
    <>
      <div className={styles.pageHead}>
        <h1>Projects</h1>
      </div>
      <section>
        {projects.length === 0 ? (
          <p className={styles.muted}>Your instructors have not set any projects yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Course</th>
                  <th>Due</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/student/projects/${p.id}`}>{p.title}</Link></td>
                    <td>{p.course}</td>
                    <td>{formatDate(p.due_at)}</td>
                    <td>{projectStatus(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
