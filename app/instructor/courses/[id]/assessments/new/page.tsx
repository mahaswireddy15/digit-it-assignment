import type { Metadata } from "next";
import Link from "next/link";
import AssessmentForm from "@/app/instructor/assessments/AssessmentForm";
import styles from "@/components/ui.module.css";
import { getOwnCourse } from "@/lib/instructor";

export const metadata: Metadata = { title: "Create assessment", description: "Create a new quiz or assessment for this course." };

export default async function NewAssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const course = await getOwnCourse((await params).id);
  return (
    <>
      <Link href={`/instructor/courses/${course.id}`} className={styles.back}>{course.title}</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>Create assessment</h1>
          <p className={styles.muted}>It starts as a draft. You add questions next, then publish.</p>
        </div>
      </div>
      <AssessmentForm courseId={course.id} />
    </>
  );
}
