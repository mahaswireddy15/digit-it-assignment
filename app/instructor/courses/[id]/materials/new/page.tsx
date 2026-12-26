import type { Metadata } from "next";
import Link from "next/link";
import MaterialForm from "@/app/instructor/materials/MaterialForm";
import styles from "@/components/ui.module.css";
import { getOwnCourse, topicNames } from "@/lib/instructor";

export const metadata: Metadata = { title: "Add material", description: "Add a note, link or file as learning material for this course." };

export default async function NewMaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const course = await getOwnCourse((await params).id);
  return (
    <>
      <Link href={`/instructor/courses/${course.id}`} className={styles.back}>{course.title}</Link>
      <div className={styles.pageHead}>
        <h1>Add material</h1>
      </div>
      <MaterialForm courseId={course.id} topics={await topicNames(course.id)} />
    </>
  );
}
