import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import CourseForm from "../CourseForm";

export const metadata: Metadata = { title: "Add course", description: "Create a new course and set its department, instructor and semester." };

export default async function NewCoursePage() {
  await requireRole("admin");
  const { rows } = await db.query(
    "SELECT id, name FROM users WHERE role = 'instructor' AND is_active ORDER BY name",
  );
  return (
    <>
      <Link href="/admin/courses" className={styles.back}>All courses</Link>
      <div className={styles.pageHead}>
        <h1>Add course</h1>
      </div>
      <CourseForm instructors={rows} />
    </>
  );
}
