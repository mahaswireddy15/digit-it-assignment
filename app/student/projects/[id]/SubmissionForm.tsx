"use client";

import { useActionState } from "react";
import { submitProject } from "@/app/student/project-actions";
import FileInput from "@/components/FileInput";
import styles from "@/components/ui.module.css";
import { PROJECT_FILE_TYPES } from "@/lib/files";
import type { FormState } from "@/lib/forms";

type Props = { projectId: number; url: string; notes: string; hasFile: boolean };

export default function SubmissionForm({ projectId, url, notes, hasFile }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitProject.bind(null, projectId), {});
  const values = state.values ?? { url, notes };
  return (
    <form action={action} className={styles.form}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}
      {state.saved && (
        <p role="status" className={styles.success}>
          Submitted. You can send a new version until the due date, or until it is marked.
        </p>
      )}
      <p className={styles.muted}>Add a link, a file, or both.</p>
      <div className={styles.field}>
        <label htmlFor="url">Link (GitHub, Google Drive or a website)</label>
        <input id="url" name="url" type="url" defaultValue={values.url} placeholder="https://" />
      </div>
      <div className={styles.field}>
        <label htmlFor="file">{hasFile ? "Replace file" : "File"}</label>
        <FileInput types={PROJECT_FILE_TYPES} />
      </div>
      <div className={styles.field}>
        <label htmlFor="notes">Notes for your instructor (optional)</label>
        <textarea id="notes" name="notes" defaultValue={values.notes} maxLength={2000} />
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Sending…" : "Submit project"}
        </button>
      </div>
    </form>
  );
}
