import type { Metadata } from "next";
import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import styles from "@/components/ui.module.css";
import { formatDate, toInputDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { getOwnProject } from "@/lib/projects";
import { deleteProject } from "../../project-actions";
import ProjectForm from "../ProjectForm";
import MarkForm from "./MarkForm";

export const metadata: Metadata = { title: "Project", description: "Review student submissions for a project, and give marks and feedback." };

export default async function InstructorProject({ params }: { params: Promise<{ id: string }> }) {
  const project = await getOwnProject((await params).id);
  const [submissions, missing] = await Promise.all([
    db.query(
      `SELECT s.id, s.url, s.notes, s.file_name, s.submitted_at, s.marks, s.feedback, u.id AS student_id, u.name
         FROM project_submissions s JOIN users u ON u.id = s.student_id
        WHERE s.project_id = $1 ORDER BY s.marks IS NOT NULL, u.name`,
      [project.id],
    ),
    db.query(
      `SELECT u.name FROM enrollments e JOIN users u ON u.id = e.student_id AND u.is_active
        WHERE e.course_id = $1
          AND NOT EXISTS (SELECT 1 FROM project_submissions WHERE project_id = $2 AND student_id = u.id)
        ORDER BY u.name`,
      [project.course_id, project.id],
    ),
  ]);

  return (
    <>
      <Link href="/instructor/projects" className={styles.back}>All projects</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>{project.title}</h1>
          <p className={styles.muted}>
            {project.course}, {project.is_open ? "due" : "closed"} {formatDate(project.due_at)}
          </p>
        </div>
        {submissions.rows.length === 0 && (
          <form action={deleteProject.bind(null, project.id)}>
            <SubmitButton className={styles.linkButton} confirmText={`Delete "${project.title}"?`}>
              Delete project
            </SubmitButton>
          </form>
        )}
      </div>

      <section>
        <h2>Submissions ({submissions.rows.length})</h2>
        {submissions.rows.length === 0 && <p className={styles.muted}>Nobody has submitted yet.</p>}
        <ul className={styles.todo}>
          {submissions.rows.map((s) => (
            <li key={s.id} className={styles.submission}>
              <div>
                <Link href={`/instructor/students/${s.student_id}`}>{s.name}</Link>
                <div className={styles.muted}>Submitted {formatDate(s.submitted_at)}</div>
                <p className={styles.links}>
                  {s.url && <a href={s.url} target="_blank" rel="noreferrer">Open link</a>}
                  {s.file_name && <a href={`/project-files/${s.id}`} target="_blank">Open {s.file_name}</a>}
                </p>
                {s.notes && <p className={styles.notes}>{s.notes}</p>}
              </div>
              <MarkForm
                submissionId={s.id}
                version={s.submitted_at.getTime()}
                student={s.name}
                maxMarks={project.max_marks}
                marks={s.marks}
                feedback={s.feedback}
              />
            </li>
          ))}
        </ul>
        {missing.rows.length > 0 && (
          <p className={`${styles.muted} ${styles.note}`}>
            Not submitted: {missing.rows.map((m) => m.name).join(", ")}
          </p>
        )}
      </section>

      <section>
        <h2>Project details</h2>
        <ProjectForm
          project={{
            id: project.id,
            title: project.title,
            description: project.description,
            due: toInputDate(project.due_at),
            maxMarks: String(project.max_marks),
          }}
        />
      </section>
    </>
  );
}
