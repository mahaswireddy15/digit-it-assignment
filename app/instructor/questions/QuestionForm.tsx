"use client";

import { useActionState } from "react";
import TopicField from "@/components/TopicField";
import styles from "@/components/ui.module.css";
import type { FormState } from "@/lib/forms";
import { saveQuestion } from "../actions";

type Props = {
  assessmentId: number;
  topics: string[];
  question?: { id: number; values: Record<string, string>; needsApproval: boolean };
};

const EMPTY: Record<string, string> = { difficulty: "medium", marks: "1", correct: "" };

/** Used to add a question, and to edit one when `question` is given. */
export default function QuestionForm({ assessmentId, topics, question }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveQuestion.bind(null, assessmentId, question?.id ?? null),
    {},
  );
  const values = state.values ?? question?.values ?? EMPTY;

  return (
    <form action={action} className={styles.form}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}

      <div className={styles.field}>
        <label htmlFor="text">Question</label>
        <textarea id="text" name="text" defaultValue={values.text} maxLength={2000} required />
      </div>

      {/* key: remounts so the chosen radio button survives the reset after an error */}
      <fieldset className={`${styles.optionSet} ${styles.field}`} key={`correct-${values.correct}`}>
        <legend>Options (select the correct one)</legend>
        {["A", "B", "C", "D"].map((letter, i) => (
          <div key={letter} className={styles.optionRow}>
            <input
              type="radio"
              name="correct"
              value={i}
              defaultChecked={values.correct === String(i)}
              aria-label={`Option ${letter} is correct`}
              required
            />
            <input
              name={`option${i}`}
              defaultValue={values[`option${i}`]}
              aria-label={`Option ${letter}`}
              placeholder={`Option ${letter}`}
              maxLength={500}
              required
            />
          </div>
        ))}
      </fieldset>

      <TopicField topics={topics} value={values.topic ?? ""} />

      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="difficulty">Difficulty</label>
          <select id="difficulty" name="difficulty" key={values.difficulty} defaultValue={values.difficulty}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="marks">Marks</label>
          <input id="marks" name="marks" type="number" min={1} max={20} defaultValue={values.marks} required />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="explanation">Explanation (optional)</label>
        <textarea id="explanation" name="explanation" defaultValue={values.explanation} maxLength={2000} />
        <small>Shown to students only after results are released.</small>
      </div>
      <div>
        {question?.needsApproval ? (
          <>
            <button type="submit" name="approve" value="1" className={styles.primary} disabled={pending}>
              {pending ? "Saving…" : "Save and approve"}
            </button>{" "}
            <button type="submit" className={styles.secondary} disabled={pending}>
              Save, keep unapproved
            </button>
          </>
        ) : (
          <button type="submit" className={styles.primary} disabled={pending}>
            {pending ? "Saving…" : question ? "Save changes" : "Add question"}
          </button>
        )}
      </div>
    </form>
  );
}
