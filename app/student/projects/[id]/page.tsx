import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "@/components/ui.module.css";
import { formatDate } from "@/lib/dates";
import { parseId } from "@/lib/params";
import { projectStatus, studentProjects } from "@/lib/projects";
import { requireStudent } from "@/lib/student";
import SubmissionForm from "./SubmissionForm";

export const metadata: Metadata = { title: "Project", description: "Submit or update your work for a project." };

export default async function StudentProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStudent();
  const id = parseId((await params).id);
  if (!id) notFound();
  const [project] = await studentProjects(user.id, id);
  if (!project) notFound();
  const canSubmit = project.is_open && project.marks === null;

  return (
    <>
      <Link href="/student/projects" className={styles.back}>All projects</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>{project.title}</h1>
          <p className={styles.muted}>{project.course}</p>
        </div>
      </div>
      <section>
        <dl className={styles.facts}>
          <div>
            <dt>Due</dt>
            <dd>{formatDate(project.due_at)}</dd>
          </div>
          <div>
            <dt>Marks</dt>
            <dd>{project.max_marks}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{projectStatus(project)}</dd>
          </div>
        </dl>
        <p className={styles.notes}>{project.description}</p>
      </section>

      {project.marks !== null && (
        <section>
          <h2>Your marks</h2>
          <p className={styles.score}>
            <strong>
              {project.marks} of {project.max_marks}
            </strong>
          </p>
          <p className={styles.notes}>{project.feedback || "Your instructor left no written feedback."}</p>
        </section>
      )}

      {project.submission_id && (
        <section>
          <h2>What you submitted</h2>
          <p className={styles.muted}>Sent {formatDate(project.submitted_at!)}</p>
          <p className={styles.links}>
            {project.url && <a href={project.url} target="_blank" rel="noreferrer">Open link</a>}
            {project.file_name && (
              <a href={`/project-files/${project.submission_id}`} target="_blank">Open {project.file_name}</a>
            )}
          </p>
          {project.notes && <p className={styles.notes}>{project.notes}</p>}
        </section>
      )}

      {canSubmit ? (
        <section>
          <h2>{project.submission_id ? "Send a new version" : "Submit your project"}</h2>
          <SubmissionForm
            projectId={project.id}
            url={project.url ?? ""}
            notes={project.notes ?? ""}
            hasFile={project.file_name !== null}
          />
        </section>
      ) : (
        !project.submission_id && (
          <section>
            <p className={styles.muted}>The due date has passed, so this project is closed.</p>
          </section>
        )
      )}
    </>
  );
}
