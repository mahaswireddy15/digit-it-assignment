import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import AssessmentTable from "@/components/AssessmentTable";
import styles from "@/components/ui.module.css";
import { db } from "@/lib/db";
import { param, type SearchParams } from "@/lib/params";
import { getEnrolledCourse, listAssessments, requireStudent } from "@/lib/student";

export const metadata: Metadata = { title: "Course", description: "Materials and assessments for one of your courses." };

type Props = { params: Promise<{ id: string }>; searchParams: SearchParams };

export default async function StudentCourse({ params, searchParams }: Props) {
  const user = await requireStudent();
  const course = await getEnrolledCourse(user.id, (await params).id);
  const sp = await searchParams;
  const q = param(sp.q);
  const topic = param(sp.topic);

  const [assessments, topics, materials] = await Promise.all([
    listAssessments(user.id, { courseId: course.id }),
    db.query(
      `SELECT DISTINCT t.name FROM topics t JOIN materials m ON m.topic_id = t.id
        WHERE t.course_id = $1 ORDER BY t.name`,
      [course.id],
    ),
    db.query(
      `SELECT m.id, m.title, t.name AS topic
         FROM materials m JOIN topics t ON t.id = m.topic_id
        WHERE m.course_id = $1
          AND ($2 = '' OR strpos(lower(m.title || ' ' || m.notes), lower($2)) > 0)
          AND ($3 = '' OR t.name = $3)
        ORDER BY t.name, m.title`,
      [course.id, q, topic],
    ),
  ]);

  return (
    <>
      <Link href="/student/courses" className={styles.back}>All courses</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>{course.title}</h1>
          <p className={styles.muted}>
            {course.code}
            {course.instructor && `, taught by ${course.instructor}`}
          </p>
        </div>
      </div>
      {course.description && <p className={styles.muted}>{course.description}</p>}

      <section className={styles.section}>
        <h2>Assessments</h2>
        {assessments.length > 0 ? (
          <AssessmentTable assessments={assessments} />
        ) : (
          <p className={styles.muted}>No assessments yet.</p>
        )}
      </section>

      <section className={styles.section}>
        <h2>Learning materials</h2>
        <Form action={`/student/courses/${course.id}`} scroll={false} className={styles.filters} key={`${q}|${topic}`}>
          <div className={styles.field}>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" type="search" defaultValue={q} />
          </div>
          <div className={styles.field}>
            <label htmlFor="topic">Topic</label>
            <select id="topic" name="topic" defaultValue={topic}>
              <option value="">All topics</option>
              {topics.rows.map((t) => (
                <option key={t.name}>{t.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className={styles.secondary}>
            Apply
          </button>
        </Form>
        {materials.rows.length === 0 ? (
          <p className={styles.muted}>
            {q || topic ? "No materials match these filters." : "No materials yet."}
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Topic</th>
                </tr>
              </thead>
              <tbody>
                {materials.rows.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <Link href={`/student/materials/${m.id}`}>{m.title}</Link>
                    </td>
                    <td>{m.topic}</td>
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
