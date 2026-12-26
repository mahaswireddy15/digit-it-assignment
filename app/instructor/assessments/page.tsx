import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { param, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Assessments", description: "Create, publish and review your quizzes and assessments." };

const STATUS: Record<string, string> = { draft: "Draft", published: "Published", released: "Results released" };

export default async function InstructorAssessments({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("instructor");
  const sp = await searchParams;
  const q = param(sp.q);
  const status = param(sp.status) in STATUS ? param(sp.status) : "";

  const { rows } = await db.query(
    `SELECT * FROM (
       SELECT a.id, a.title, c.title AS course,
              CASE WHEN a.results_released THEN 'released' ELSE a.status END AS status,
              (SELECT count(*) FROM questions WHERE assessment_id = a.id)::int AS questions,
              (SELECT count(*) FROM attempts WHERE assessment_id = a.id AND submitted_at IS NOT NULL)::int AS submitted
         FROM assessments a JOIN courses c ON c.id = a.course_id
        WHERE c.instructor_id = $1 AND c.is_active) x
      WHERE ($2 = '' OR strpos(lower(title || ' ' || course), lower($2)) > 0)
        AND ($3 = '' OR status = $3)
      ORDER BY course, title`,
    [user.id, q, status],
  );

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1>Assessments</h1>
          <p className={styles.muted}>To create one, open its course.</p>
        </div>
      </div>
      <section>
        <Form action="/instructor/assessments" className={styles.filters} key={`${q}|${status}`}>
          <div className={styles.field}>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" type="search" defaultValue={q} />
          </div>
          <div className={styles.field}>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={status}>
              <option value="">Any status</option>
              {Object.entries(STATUS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <button type="submit" className={styles.secondary}>Apply</button>
        </Form>
        {rows.length === 0 ? (
          <p className={styles.empty}>
            {q || status ? "No assessments match these filters." : "No assessments yet."}
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Course</th>
                  <th className={styles.num}>Questions</th>
                  <th className={styles.num}>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/instructor/assessments/${a.id}`}>{a.title}</Link>
                    </td>
                    <td>{a.course}</td>
                    <td className={styles.num}>{a.questions}</td>
                    <td className={styles.num}>{a.submitted}</td>
                    <td className={a.status === "draft" ? styles.off : undefined}>{STATUS[a.status]}</td>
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
