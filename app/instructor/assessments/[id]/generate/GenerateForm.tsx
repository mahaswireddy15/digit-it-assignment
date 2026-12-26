"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { generateBatch } from "@/app/instructor/actions";
import TopicField from "@/components/TopicField";
import styles from "@/components/ui.module.css";
import { BATCH_SIZE, MAX_GENERATE } from "@/lib/generation";

const MAX_QUESTIONS = MAX_GENERATE;

type Props = {
  assessmentId: number;
  backHref: string;
  topics: string[];
  materials: { id: number; title: string; topic: string }[];
  /** Questions already in the draft. New ones are added after them. */
  existing: number;
};

type Progress = { added: number; total: number };

/**
 * Generates up to MAX_QUESTIONS questions in batches of BATCH_SIZE. Each batch is one
 * request, and is saved as soon as it arrives, so stopping part-way keeps what was made.
 */
export default function GenerateForm({ assessmentId, backHref, topics, materials, existing }: Props) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [progress, setProgress] = useState<Progress>({ added: 0, total: 0 });
  const [problem, setProblem] = useState("");
  const stopRequested = useRef(false);
  // A ref, not state: a second Enter before the re-render must not start another run.
  const busy = useRef(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Pressing Enter in the count box submits the form again. Ignore that while a run is going.
    if (busy.current) return;
    busy.current = true;
    const form = new FormData(event.currentTarget);
    const total = Number(form.get("count"));
    if (!Number.isInteger(total) || total < 1 || total > MAX_QUESTIONS) {
      setProblem(`Enter a number of questions from 1 to ${MAX_QUESTIONS}.`);
      return;
    }
    const input = {
      topic: String(form.get("topic") ?? ""),
      difficulty: String(form.get("difficulty") ?? ""),
      material: String(form.get("material") ?? ""),
    };

    setProblem("");
    setRunning(true);
    setStopping(false);
    stopRequested.current = false;
    setProgress({ added: 0, total });

    let added = 0;
    let error = "";
    while (added < total && !stopRequested.current) {
      const result = await generateBatch(assessmentId, {
        ...input,
        count: Math.min(BATCH_SIZE, total - added),
      });
      if (result.error) {
        error = result.error;
        break;
      }
      if (result.added === 0) {
        error = "The AI did not return usable questions this time. Try again, or word the topic differently.";
        break;
      }
      added += result.added;
      setProgress({ added: Math.min(added, total), total });
    }

    busy.current = false;
    setRunning(false);
    setStopping(false);
    if (error) {
      // Stay here so the message can be read. Questions saved so far are kept in the draft.
      setProblem(added > 0 ? `${error} ${added} question${added === 1 ? " was" : "s were"} saved before this.` : error);
      return;
    }
    // Finished, or stopped by the instructor: go to the review of whatever was added.
    router.push(added > 0 ? `${backHref}?added=${added}` : backHref);
  }

  function stop() {
    stopRequested.current = true;
    setStopping(true);
  }

  return (
    <form onSubmit={onSubmit} className={styles.form}>
      {problem && <p role="alert" className={styles.error}>{problem}</p>}
      {existing > 0 && (
        <p className={styles.warning}>
          This draft already has {existing} question{existing === 1 ? "" : "s"}. The new ones are added after them, so check the total on the assessment page afterwards.
        </p>
      )}

      <TopicField topics={topics} value="" />
      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="difficulty">Difficulty</label>
          <select id="difficulty" name="difficulty" defaultValue="medium" disabled={running}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="count">Number of questions</label>
          <input
            id="count"
            name="count"
            type="number"
            min={1}
            max={MAX_QUESTIONS}
            defaultValue={10}
            disabled={running}
            required
          />
          <small>
            Up to {MAX_QUESTIONS}. The AI writes {BATCH_SIZE} at a time.
          </small>
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor="material">Base them on a learning material (optional)</label>
        <select id="material" name="material" defaultValue="" disabled={running}>
          <option value="">No, use the topic only</option>
          {materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title} ({m.topic})
            </option>
          ))}
        </select>
        <small>The topic and material are sent to an AI service (Groq or Google Gemini). No student information is sent.</small>
      </div>

      {running && (
        <div className={styles.field} role="status" aria-live="polite">
          <progress value={progress.added} max={progress.total} aria-label="Questions generated">
            {progress.added} of {progress.total}
          </progress>
          <span className={styles.muted}>
            {stopping
              ? "Stopping after the current batch…"
              : `${progress.added} of ${progress.total} questions ready. This can take a minute or two for larger sets.`}
          </span>
        </div>
      )}

      <div className={styles.actions}>
        {running ? (
          <button type="button" className={styles.secondary} onClick={stop} disabled={stopping}>
            Stop after this batch
          </button>
        ) : (
          <button type="submit" className={styles.primary}>
            Generate questions
          </button>
        )}
      </div>
    </form>
  );
}
