import type { Metadata } from "next";
import { CourseBlocks, plural } from "@/components/Blocks";
import styles from "@/components/ui.module.css";
import { db } from "@/lib/db";
import { requireStudent } from "@/lib/student";

export const metadata: Metadata = { title: "My courses", description: "The courses you are enrolled in, with their materials and assessments." };

export default async function StudentCourses() {
  const user = await requireStudent();
  const { rows } = await db.query(
    `SELECT c.id, c.code, c.title, u.name AS instructor,
            (SELECT count(*) FROM materials WHERE course_id = c.id)::int AS materials,
            (SELECT count(*) FROM assessments WHERE course_id = c.id AND status = 'published')::int AS assessments
       FROM courses c
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = $1
       LEFT JOIN users u ON u.id = c.instructor_id
      WHERE c.is_active ORDER BY c.code`,
    [user.id],
  );

  return (
    <>
      <div className={styles.pageHead}>
        <h1>My courses</h1>
      </div>
      {rows.length === 0 ? (
        <section>
          <p className={styles.muted}>You are not enrolled in any course yet. Contact your administrator.</p>
        </section>
      ) : (
        <CourseBlocks
          base="/student/courses"
          courses={rows.map((c) => ({
            ...c,
            detail: c.instructor ?? "No instructor assigned",
            facts: [plural(c.materials, "material"), plural(c.assessments, "assessment")],
          }))}
        />
      )}
    </>
  );
}
