import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { param, type SearchParams } from "@/lib/params";
import { instructorProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "Projects", description: "Projects you set for your courses, and the student submissions for each." };

export default async function InstructorProjects({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("instructor");
  const q = param((await searchParams).q);
  const projects = await instructorProjects(user.id, q);

  return (
    <>
      <div className={styles.pageHead}>
        <h1>Projects</h1>
        <Link href="/instructor/projects/new" className={styles.primary}>Create project</Link>
      </div>
      <section>
        <Form action="/instructor/projects" className={styles.filters} key={q}>
          <div className={styles.field}>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" type="search" defaultValue={q} />
          </div>
          <button type="submit" className={styles.secondary}>Apply</button>
        </Form>
        {projects.length === 0 ? (
          <p className={styles.empty}>{q ? "No projects match this search." : "No projects yet."}</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Course</th>
                  <th>Due</th>
                  <th className={styles.num}>Submitted</th>
                  <th className={styles.num}>To mark</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/instructor/projects/${p.id}`}>{p.title}</Link></td>
                    <td>{p.course}</td>
                    <td className={p.is_open ? undefined : styles.off}>
                      {formatDate(p.due_at)}{!p.is_open && " (closed)"}
                    </td>
                    <td className={styles.num}>{p.submitted}</td>
                    <td className={styles.num}>{p.unmarked}</td>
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
