"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadAttempt, saveAnswers, submitAttempt } from "@/app/student/actions";
import styles from "@/components/ui.module.css";
import type { Picks } from "@/lib/attempts";

type Props = {
  attemptId: number;
  questions: { id: number; text: string; options: string[]; marks: number }[];
  savedPicks: Picks;
  remainingMs: number;
};

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// The countdown here is only a display. The server holds the real deadline and refuses
// answers after it, so changing this page or the computer's clock gains no time.
export default function TestForm({ attemptId, questions, savedPicks, remainingMs }: Props) {
  const router = useRouter();
  const [picks, setPicks] = useState(savedPicks);
  const [seconds, setSeconds] = useState(Math.ceil(remainingMs / 1000));
  const [saveState, setSaveState] = useState<"saved" | "saving" | "failed">("saved");
  const [submitting, setSubmitting] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);

  const endsAt = useRef(0);
  const unsaved = useRef<Picks>({}); // picks the server has not confirmed yet
  const pickCount = useRef(0);
  const isSaving = useRef(false);
  const isSubmitting = useRef(false);

  /** Takes the time left and the saved answers from the server. */
  const sync = useCallback(async () => {
    const picksBefore = pickCount.current;
    const attempt = await loadAttempt(attemptId).catch(() => undefined);
    if (attempt === undefined) return; // offline: keep counting down
    if (attempt === null) return router.refresh(); // ended, perhaps in another tab
    endsAt.current = Date.now() + attempt.remainingMs;
    if (picksBefore === pickCount.current) setPicks({ ...attempt.picks, ...unsaved.current });
  }, [attemptId, router]);

  const submit = useCallback(async () => {
    if (isSubmitting.current) return;
    isSubmitting.current = true;
    setSubmitting(true);
    try {
      await submitAttempt(attemptId, unsaved.current);
      router.refresh();
    } catch {
      setSubmitFailed(true);
      setSubmitting(false);
      // Lets the student, or the countdown at zero, try again shortly.
      setTimeout(() => (isSubmitting.current = false), 3000);
    }
  }, [attemptId, router]);

  useEffect(() => {
    endsAt.current = Date.now() + remainingMs;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) submit();
    }, 500);
    // Coming back to the tab, or waking the computer, re-reads the server's time.
    const onVisible = () => document.visibilityState === "visible" && sync();
    document.addEventListener("visibilitychange", onVisible);
    sync();
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [remainingMs, submit, sync]);

  async function flush() {
    if (isSaving.current) return;
    isSaving.current = true;
    setSaveState("saving");
    try {
      while (Object.keys(unsaved.current).length > 0) {
        const batch = { ...unsaved.current };
        if (!(await saveAnswers(attemptId, batch))) {
          router.refresh(); // no longer running
          break;
        }
        // Keep anything the student changed again while this batch was being saved.
        for (const id of Object.keys(batch).map(Number)) {
          if (unsaved.current[id] === batch[id]) delete unsaved.current[id];
        }
      }
      setSaveState("saved");
    } catch {
      setSaveState("failed");
      setTimeout(flush, 4000);
    } finally {
      isSaving.current = false;
    }
  }

  function pick(questionId: number, option: number) {
    pickCount.current++;
    unsaved.current[questionId] = option;
    setPicks((current) => ({ ...current, [questionId]: option }));
    flush();
  }

  const answered = questions.filter((q) => picks[q.id] !== undefined).length;

  return (
    <form
      className={styles.card}
      onSubmit={(event) => {
        event.preventDefault();
        const missing = questions.length - answered;
        const warning = missing > 0 ? `You have not answered ${missing} of ${questions.length} questions. ` : "";
        if (window.confirm(`${warning}Submit now? You can't change your answers afterwards.`)) submit();
      }}
    >
      <div className={styles.testBar}>
        <span className={seconds <= 60 ? styles.timeLow : styles.time} role="timer">
          {clock(seconds)} left
        </span>
        <span>
          {answered} of {questions.length} answered
        </span>
        <span role="status">
          {saveState === "saving" && "Saving…"}
          {saveState === "failed" && "Not saved. Trying again…"}
          {saveState === "saved" && answered > 0 && "Answers saved"}
        </span>
      </div>

      <ol className={styles.questions}>
        {questions.map((q, n) => (
          <li key={q.id}>
            <fieldset className={styles.choices} disabled={submitting || seconds === 0}>
              <legend className={styles.questionText}>
                {n + 1}. {q.text}{" "}
                <span className={styles.marks}>
                  {q.marks} {q.marks === 1 ? "mark" : "marks"}
                </span>
              </legend>
              {q.options.map((option, i) => (
                <label key={i}>
                  <input
                    type="radio"
                    name={`q${q.id}`}
                    checked={picks[q.id] === i}
                    onChange={() => pick(q.id, i)}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </fieldset>
          </li>
        ))}
      </ol>

      {submitFailed && !submitting && (
        <p role="alert" className={styles.error}>
          We couldn&apos;t submit your answers. Check your connection and try again.
        </p>
      )}
      <button type="submit" className={`${styles.primary} ${styles.submitTest}`} disabled={submitting}>
        {submitting ? "Submitting…" : "Submit answers"}
      </button>
    </form>
  );
}
