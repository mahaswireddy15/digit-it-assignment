import type { Metadata } from "next";
import { CourseBlocks, plural } from "@/components/Blocks";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { instructorCourses } from "@/lib/reports";

export const metadata: Metadata = { title: "Courses", description: "Your courses, with their students, materials and assessments." };

export default async function InstructorCourses() {
  const user = await requireRole("instructor");
  const courses = await instructorCourses(user.id);
  return (
    <>
      <div className={styles.pageHead}>
        <h1>Courses</h1>
      </div>
      {courses.length === 0 ? (
        <section>
          <p className={styles.muted}>
            No courses are assigned to you yet. An administrator assigns instructors to courses.
          </p>
        </section>
      ) : (
        <CourseBlocks
          base="/instructor/courses"
          courses={courses.map((c) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            description: c.description,
            detail:
              c.average === null
                ? "No results yet"
                : `Average ${c.average}% · ${c.passRate}% passed`,
            facts: [
              plural(c.students, "student"),
              plural(c.materials, "material"),
              plural(c.quizzes, "quiz", "quizzes"),
              plural(c.assessments, "assessment"),
            ],
            attention: [
              c.unapproved > 0 ? `${plural(c.unapproved, "AI question")} to approve` : "",
              c.drafts > 0 ? `${plural(c.drafts, "draft")} not published` : "",
            ].filter(Boolean),
          }))}
        />
      )}
    </>
  );
}
