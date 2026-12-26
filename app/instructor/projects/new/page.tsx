import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { instructorCourses } from "@/lib/reports";
import ProjectForm from "../ProjectForm";

export const metadata: Metadata = { title: "Create project", description: "Set up a project with a description, due date and submission rules." };

export default async function NewProjectPage() {
  const user = await requireRole("instructor");
  const courses = await instructorCourses(user.id);
  return (
    <>
      <Link href="/instructor/projects" className={styles.back}>All projects</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>Create project</h1>
          <p className={styles.muted}>Enrolled students see it as soon as you create it.</p>
        </div>
      </div>
      <ProjectForm courses={courses.map(({ id, title }) => ({ id, title }))} />
    </>
  );
}
