"use client";

import { useActionState } from "react";
import FileInput from "@/components/FileInput";
import TopicField from "@/components/TopicField";
import styles from "@/components/ui.module.css";
import { FILE_TYPES } from "@/lib/files";
import type { FormState } from "@/lib/forms";
import { saveMaterial } from "../actions";

type Props = {
  courseId: number;
  topics: string[];
  material?: { id: number; title: string; topic: string; notes: string; url: string; fileName: string | null };
};

/** Used to add a material, and to edit one when `material` is given. */
export default function MaterialForm({ courseId, topics, material }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveMaterial.bind(null, courseId, material?.id ?? null),
    {},
  );
  const values = state.values ?? material ?? { title: "", topic: "", notes: "", url: "" };

  return (
    <form action={action} className={styles.form}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}

      <div className={styles.field}>
        <label htmlFor="title">Title</label>
        <input id="title" name="title" defaultValue={values.title} maxLength={150} required />
      </div>
      <TopicField topics={topics} value={values.topic} />
      <p className={styles.muted}>Add at least one of the following.</p>
      <div className={`${styles.field} ${styles.tall}`}>
        <label htmlFor="notes">Notes</label>
        <textarea id="notes" name="notes" defaultValue={values.notes} maxLength={50000} />
      </div>
      <div className={styles.field}>
        <label htmlFor="url">Web link</label>
        <input id="url" name="url" type="url" defaultValue={values.url} placeholder="https://" />
      </div>
      <div className={styles.field}>
        <label htmlFor="file">{material?.fileName ? "Replace file" : "File"}</label>
        <FileInput types={FILE_TYPES} />
        {material?.fileName && (
          <>
            <a href={`/materials/${material.id}/file`} target="_blank">Open {material.fileName}</a>
            <span className={styles.optionRow}>
              <input id="removeFile" name="removeFile" type="checkbox" />
              <label htmlFor="removeFile">Remove this file</label>
            </span>
          </>
        )}
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : material ? "Save changes" : "Add material"}
        </button>
      </div>
    </form>
  );
}
