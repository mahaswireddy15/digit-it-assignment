import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import ResultTable from "@/components/ResultTable";
import { TopicScores } from "@/components/TopicReport";
import styles from "@/components/ui.module.css";
import { finishExpired } from "@/lib/attempts";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import type { SearchParams } from "@/lib/params";
import { reportFilters, resultRows, summarise, topicScores } from "@/lib/reports";

export const metadata: Metadata = { title: "Reports", description: "Results across your courses, with filters and a CSV export." };

const SHOWN = 100;

export default async function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("instructor");
  await finishExpired({});
  const f = reportFilters(await searchParams);

  const [rows, courses, assessments, topics] = await Promise.all([
    resultRows(user.id, f),
    db.query("SELECT id, title FROM courses WHERE instructor_id = $1 AND is_active ORDER BY title", [user.id]),
    db.query(
      `SELECT a.id, a.title FROM assessments a JOIN courses c ON c.id = a.course_id
        WHERE c.instructor_id = $1 AND c.is_active AND a.status = 'published' ORDER BY a.title`,
      [user.id],
    ),
    topicScores(user.id),
  ]);
  const summary = summarise(rows);
  const query = new URLSearchParams({
    q: f.q,
    course: String(f.course ?? ""),
    assessment: String(f.assessment ?? ""),
    outcome: f.outcome,
  }).toString();

  return (
    <>
      <div className={styles.pageHead}>
        <h1>Reports</h1>
        {rows.length > 0 && (
          <a href={`/instructor/reports/export?${query}`} className={styles.primary}>
            Download CSV
          </a>
        )}
      </div>

      <section>
        <Form action="/instructor/reports" className={styles.filters} key={query}>
          <div className={styles.field}>
            <label htmlFor="q">Student</label>
            <input id="q" name="q" type="search" defaultValue={f.q} />
          </div>
          <div className={styles.field}>
            <label htmlFor="course">Course</label>
            <select id="course" name="course" defaultValue={f.course ?? ""}>
              <option value="">All courses</option>
              {courses.rows.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="assessment">Assessment</label>
            <select id="assessment" name="assessment" defaultValue={f.assessment ?? ""}>
              <option value="">All assessments</option>
              {assessments.rows.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="outcome">Outcome</label>
            <select id="outcome" name="outcome" defaultValue={f.outcome}>
              <option value="">Any outcome</option>
              <option value="passed">Passed</option>
              <option value="not-passed">Not passed</option>
            </select>
          </div>
          <button type="submit" className={styles.secondary}>
            Apply
          </button>
        </Form>

        {summary ? (
          <>
            <dl className={`${styles.facts} ${styles.summary}`}>
              <div>
                <dt>Results</dt>
                <dd>{summary.results}</dd>
              </div>
              <div>
                <dt>Average score</dt>
                <dd>{summary.average}%</dd>
              </div>
              <div>
                <dt>Passed</dt>
                <dd>
                  {summary.passed} of {summary.results} ({summary.passRate}%)
                </dd>
              </div>
            </dl>
            <ResultTable rows={rows.slice(0, SHOWN)} showStudent />
            {rows.length > SHOWN && (
              <p className={styles.muted}>
                Showing the latest {SHOWN} of {rows.length}. The CSV file has all of them.
              </p>
            )}
          </>
        ) : (
          <p className={styles.empty}>
            No results match. <Link href="/instructor/reports">Clear filters</Link>
          </p>
        )}
      </section>

      {topics.length > 0 && (
        <section>
          <h2>Class performance by topic</h2>
          <TopicScores topics={topics} showCourse />
        </section>
      )}
    </>
  );
}
