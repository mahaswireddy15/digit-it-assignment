import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ResultTable from "@/components/ResultTable";
import { TopicScores } from "@/components/TopicReport";
import styles from "@/components/ui.module.css";
import { finishExpired } from "@/lib/attempts";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseId } from "@/lib/params";
import { resultRows, topicScores } from "@/lib/reports";

export const metadata: Metadata = { title: "Student report", description: "A student's results and topic-wise performance in your courses." };

export default async function StudentReport({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("instructor");
  const id = parseId((await params).id);
  if (!id) notFound();
  await finishExpired({ studentId: id });

  // Only students who are, or were, in one of this instructor's courses.
  const { rows } = await db.query(
    `SELECT u.name, u.email FROM users u
      WHERE u.id = $1 AND u.role = 'student' AND EXISTS (
        SELECT 1 FROM courses c
         WHERE c.instructor_id = $2 AND c.is_active
           AND (EXISTS (SELECT 1 FROM enrollments WHERE course_id = c.id AND student_id = u.id)
             OR EXISTS (SELECT 1 FROM attempts p JOIN assessments a ON a.id = p.assessment_id
                         WHERE a.course_id = c.id AND p.student_id = u.id)))`,
    [id, user.id],
  );
  if (!rows[0]) notFound();
  const [topics, results] = await Promise.all([topicScores(user.id, id), resultRows(user.id, { student: id })]);

  return (
    <>
      <Link href="/instructor/reports" className={styles.back}>All results</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>{rows[0].name}</h1>
          <p className={styles.muted}><a href={`mailto:${rows[0].email}`}>{rows[0].email}</a></p>
        </div>
      </div>
      {results.length === 0 ? (
        <p className={styles.muted}>This student has not submitted any of your assessments yet.</p>
      ) : (
        <>
          <section>
            <h2 className={styles.firstHeading}>Performance by topic</h2>
            <TopicScores topics={topics} showCourse />
          </section>
          <section className={styles.section}>
            <h2>Results</h2>
            <ResultTable rows={results} />
          </section>
        </>
      )}
    </>
  );
}
