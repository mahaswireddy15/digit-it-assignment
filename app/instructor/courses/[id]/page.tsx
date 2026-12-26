import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { db } from "@/lib/db";
import { getOwnCourse, topicNames } from "@/lib/instructor";
import { param, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Course", description: "Materials, assessments and students for one of your courses." };

type Props = { params: Promise<{ id: string }>; searchParams: SearchParams };

export default async function CoursePage({ params, searchParams }: Props) {
  const course = await getOwnCourse((await params).id);
  const sp = await searchParams;
  const q = param(sp.q);
  const topic = param(sp.topic);

  const [topics, materials, assessments] = await Promise.all([
    topicNames(course.id),
    db.query(
      `SELECT m.id, m.title, t.name AS topic, m.file_name, m.notes <> '' AS has_notes, m.url
         FROM materials m JOIN topics t ON t.id = m.topic_id
        WHERE m.course_id = $1
          AND ($2 = '' OR strpos(lower(m.title), lower($2)) > 0)
          AND ($3 = '' OR t.name = $3)
        ORDER BY t.name, m.title`,
      [course.id, q, topic],
    ),
    db.query(
      `SELECT a.id, a.title, a.duration_minutes, a.pass_marks, a.status,
              count(q.id)::int AS questions, COALESCE(sum(q.marks), 0)::int AS total
         FROM assessments a LEFT JOIN questions q ON q.assessment_id = a.id
        WHERE a.course_id = $1 GROUP BY a.id ORDER BY a.created_at DESC, a.id DESC`,
      [course.id],
    ),
  ]);

  return (
    <>
      <Link href="/instructor/courses" className={styles.back}>All courses</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>{course.title}</h1>
          <p className={styles.muted}>{course.code}</p>
        </div>
      </div>
      {course.description && <p className={styles.muted}>{course.description}</p>}

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2>Assessments</h2>
          <Link href={`/instructor/courses/${course.id}/assessments/new`} className={styles.primary}>
            Create assessment
          </Link>
        </div>
        {assessments.rows.length === 0 ? (
          <p className={styles.muted}>No assessments yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th className={styles.num}>Questions</th>
                  <th className={styles.num}>Pass marks</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {assessments.rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/instructor/assessments/${a.id}`}>{a.title}</Link>
                    </td>
                    <td className={styles.num}>{a.questions}</td>
                    <td className={styles.num}>
                      {a.pass_marks} of {a.total}
                    </td>
                    <td>{a.duration_minutes} min</td>
                    <td className={a.status === "draft" ? styles.off : undefined}>
                      {a.status === "draft" ? "Draft" : "Published"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2>Learning materials</h2>
          <Link href={`/instructor/courses/${course.id}/materials/new`} className={styles.primary}>
            Add material
          </Link>
        </div>
        <Form
          action={`/instructor/courses/${course.id}`}
          scroll={false}
          className={styles.filters}
          key={`${q}|${topic}`}
        >
          <div className={styles.field}>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" type="search" defaultValue={q} />
          </div>
          <div className={styles.field}>
            <label htmlFor="topic">Topic</label>
            <select id="topic" name="topic" defaultValue={topic}>
              <option value="">All topics</option>
              {topics.map((t) => (
                <option key={t}>{t}</option>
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
                  <th>Contains</th>
                </tr>
              </thead>
              <tbody>
                {materials.rows.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <Link href={`/instructor/materials/${m.id}`}>{m.title}</Link>
                    </td>
                    <td>{m.topic}</td>
                    <td>
                      {[m.has_notes && "Notes", m.url && "Link", m.file_name && "File"]
                        .filter(Boolean)
                        .join(", ")}
                    </td>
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
