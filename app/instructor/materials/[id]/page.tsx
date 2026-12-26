import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SubmitButton from "@/components/SubmitButton";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOwnCourse, topicNames } from "@/lib/instructor";
import { parseId } from "@/lib/params";
import { deleteMaterial } from "../../actions";
import MaterialForm from "../MaterialForm";

export const metadata: Metadata = { title: "Edit material", description: "Edit a learning material for one of your courses." };

export default async function MaterialPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("instructor");
  const { rows } = await db.query(
    `SELECT m.id, m.course_id, m.title, t.name AS topic, m.notes, m.url, m.file_name AS "fileName"
       FROM materials m JOIN topics t ON t.id = m.topic_id WHERE m.id = $1`,
    [parseId((await params).id)],
  );
  if (!rows[0]) notFound();
  const { course_id, ...material } = rows[0];
  const course = await getOwnCourse(course_id); // not found unless they own the course

  return (
    <>
      <Link href={`/instructor/courses/${course.id}`} className={styles.back}>{course.title}</Link>
      <div className={styles.pageHead}>
        <h1>Edit material</h1>
        <form action={deleteMaterial.bind(null, material.id)}>
          <SubmitButton className={styles.linkButton} confirmText={`Delete "${material.title}"?`}>
            Delete material
          </SubmitButton>
        </form>
      </div>
      <MaterialForm courseId={course.id} topics={await topicNames(course.id)} material={material} />
    </>
  );
}
