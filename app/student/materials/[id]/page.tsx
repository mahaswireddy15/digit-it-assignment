import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "@/components/ui.module.css";
import { db } from "@/lib/db";
import { parseId } from "@/lib/params";
import { requireStudent } from "@/lib/student";

export const metadata: Metadata = { title: "Material", description: "Read a learning material from one of your courses." };

export default async function StudentMaterial({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStudent();
  const { rows } = await db.query(
    `SELECT m.id, m.title, m.notes, m.url, m.file_name, t.name AS topic, c.id AS course_id, c.title AS course
       FROM materials m
       JOIN topics t ON t.id = m.topic_id
       JOIN courses c ON c.id = m.course_id AND c.is_active
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = $2
      WHERE m.id = $1`,
    [parseId((await params).id), user.id],
  );
  const material = rows[0];
  if (!material) notFound();

  return (
    <>
      <Link href={`/student/courses/${material.course_id}`} className={styles.back}>{material.course}</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>{material.title}</h1>
          <p className={styles.muted}>{material.topic}</p>
        </div>
      </div>
      <section>
        {(material.file_name || material.url) && (
          <p className={styles.links}>
            {material.file_name && (
              <a href={`/materials/${material.id}/file`} target="_blank">Open {material.file_name}</a>
            )}
            {material.url && (
              <a href={material.url} target="_blank" rel="noreferrer">Open the web page</a>
            )}
          </p>
        )}
        {material.notes && <div className={styles.notes}>{material.notes}</div>}
      </section>
    </>
  );
}
