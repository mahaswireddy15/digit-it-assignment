import type { Metadata } from "next";
import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import styles from "@/components/ui.module.css";
import { finishExpired } from "@/lib/attempts";
import { db } from "@/lib/db";
import { getOwnAssessment, publishProblems } from "@/lib/instructor";
import {
  approveAllQuestions,
  approveQuestion,
  deleteAssessment,
  deleteQuestion,
  publishAssessment,
  releaseResults,
  returnToDraft,
} from "../../actions";
import AssessmentForm from "../AssessmentForm";

export const metadata: Metadata = { title: "Assessment", description: "Set an assessment's questions, timing and passing marks, and see its results." };

export default async function AssessmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string }>;
}) {
  const assessment = await getOwnAssessment((await params).id);
  const added = Number((await searchParams).added);
  const isDraft = assessment.status === "draft";

  await finishExpired({ assessmentId: assessment.id });

  const [problems, { rows: questions }, { rows: students }] = await Promise.all([
    publishProblems(db, assessment.id),
    db.query(
      `SELECT q.id, q.text, q.options, q.correct_option, q.explanation, q.difficulty, q.marks,
              q.source, q.is_approved, t.name AS topic
         FROM questions q JOIN topics t ON t.id = q.topic_id
        WHERE q.assessment_id = $1 ORDER BY q.id`,
      [assessment.id],
    ),
    // Enrolled students, plus anyone who took it and has since left the course.
    db.query(
      `SELECT u.id, u.name, t.id AS attempt_id, t.submitted_at, t.score, t.total
         FROM users u LEFT JOIN attempts t ON t.student_id = u.id AND t.assessment_id = $1
        WHERE t.id IS NOT NULL
           OR EXISTS (SELECT 1 FROM enrollments WHERE course_id = $2 AND student_id = u.id)
        ORDER BY u.name`,
      [assessment.id, assessment.course_id],
    ),
  ]);
  const started = students.filter((s) => s.attempt_id);
  const running = started.filter((s) => !s.submitted_at);
  const total = questions.reduce((sum, q) => sum + q.marks, 0);

  const pending = questions.filter((q) => !q.is_approved).length;
  return (
    <>
      <Link href={`/instructor/courses/${assessment.course_id}`} className={styles.back}>
        {assessment.course_title}
      </Link>
      {Number.isInteger(added) && added > 0 && (
        <p role="status" className={styles.success}>
          {added} AI question{added === 1 ? "" : "s"} added. Check them, then approve them all at once or one by one before you publish.
        </p>
      )}
      <div className={styles.pageHead}>
        <div>
          <h1>{assessment.title}</h1>
          <p className={styles.muted}>
            {assessment.kind === "quiz" ? "Quiz" : "Assessment"} ·{" "}
            {isDraft
              ? "Draft, not visible to students"
              : assessment.results_released
                ? "Results released, closed to new attempts"
                : "Published to enrolled students"}
          </p>
        </div>
        <div className={styles.actions}>
          {isDraft ? (
            <>
              <form action={deleteAssessment.bind(null, assessment.id)}>
                <SubmitButton
                  className={styles.linkButton}
                  confirmText={`Delete "${assessment.title}" and its questions?`}
                >
                  Delete
                </SubmitButton>
              </form>
              {problems.length === 0 && (
                <form action={publishAssessment.bind(null, assessment.id)}>
                  <SubmitButton className={styles.primary}>Publish</SubmitButton>
                </form>
              )}
            </>
          ) : started.length === 0 ? (
            <form action={returnToDraft.bind(null, assessment.id)}>
              <SubmitButton className={styles.secondary}>Return to draft</SubmitButton>
            </form>
          ) : (
            !assessment.results_released &&
            running.length === 0 && (
              <form action={releaseResults.bind(null, assessment.id)}>
                <SubmitButton
                  className={styles.primary}
                  confirmText="Release results? Students will see their scores and the correct answers, and nobody else can take this assessment."
                >
                  Release results
                </SubmitButton>
              </form>
            )
          )}
        </div>
      </div>

      {isDraft && problems.length > 0 && (
        <div className={styles.warning}>
          Before you can publish:
          <ul>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      {!isDraft && (
        <section>
          <h2 className={styles.firstHeading}>
            Submissions ({started.length - running.length} of {students.length})
          </h2>
          {running.length > 0 && (
            <p className={styles.muted}>
              You can release results once everyone who started has finished ({running.length} still working).
            </p>
          )}
          {students.length === 0 ? (
            <p className={styles.muted}>No students are enrolled in this course.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Score</th>
                    <th>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link href={`/instructor/students/${s.id}`}>{s.name}</Link>
                      </td>
                      <td>{s.submitted_at ? `${s.score} of ${s.total}` : "\u2013"}</td>
                      <td className={s.submitted_at ? undefined : styles.off}>
                        {s.submitted_at
                          ? s.score >= assessment.pass_marks ? "Passed" : "Not passed"
                          : s.attempt_id ? "In progress" : "Not attempted"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className={styles.section}>
        <h2>Settings</h2>
        {isDraft ? (
          <AssessmentForm
            courseId={assessment.course_id}
            assessment={{
              id: assessment.id,
              title: assessment.title,
              instructions: assessment.instructions,
              duration: String(assessment.duration_minutes),
              passMarks: String(assessment.pass_marks),
              kind: assessment.kind,
            }}
          />
        ) : (
          <dl className={styles.facts}>
            <div>
              <dt>Type</dt>
              <dd>{assessment.kind === "quiz" ? "Quiz" : "Assessment"}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>{assessment.duration_minutes} minutes</dd>
            </div>
            <div>
              <dt>Passing marks</dt>
              <dd>
                {assessment.pass_marks} of {total}
              </dd>
            </div>
            {assessment.instructions && (
              <div>
                <dt>Instructions</dt>
                <dd>{assessment.instructions}</dd>
              </div>
            )}
          </dl>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2>
            Questions ({questions.length}), {total} {total === 1 ? "mark" : "marks"}
          </h2>
          {isDraft && (
            <div className={styles.actions}>
              {pending > 0 && (
                <form action={approveAllQuestions.bind(null, assessment.id)}>
                  <SubmitButton className={styles.primary}>
                    Approve all {pending} AI question{pending === 1 ? "" : "s"}
                  </SubmitButton>
                </form>
              )}
              <Link href={`/instructor/assessments/${assessment.id}/generate`} className={styles.secondary}>
                Generate with AI
              </Link>
              <Link href={`/instructor/assessments/${assessment.id}/questions/new`} className={styles.primary}>
                Add question
              </Link>
            </div>
          )}
        </div>
        {questions.length === 0 ? (
          <p className={styles.muted}>No questions yet.</p>
        ) : (
          <ol className={styles.questions}>
            {questions.map((q, n) => (
              <li key={q.id}>
                {!q.is_approved && (
                  <div className={`${styles.warning} ${styles.review}`}>
                    Written by AI. Check the question and the marked answer.
                    <form action={approveQuestion.bind(null, assessment.id, q.id)}>
                      <SubmitButton className={styles.secondary} aria-label={`Approve question ${n + 1}`}>
                        Approve
                      </SubmitButton>
                    </form>
                  </div>
                )}
                <p className={styles.questionText}>
                  {n + 1}. {q.text}
                </p>
                <ol className={styles.options}>
                  {q.options.map((option: string, i: number) => (
                    <li key={i} className={i === q.correct_option ? styles.correct : undefined}>
                      {option}
                      {i === q.correct_option && " (correct)"}
                    </li>
                  ))}
                </ol>
                {q.explanation && <p className={styles.muted}>{q.explanation}</p>}
                <div className={styles.actions}>
                  <span className={styles.muted}>
                    {q.topic}, {q.difficulty}, {q.marks} {q.marks === 1 ? "mark" : "marks"}
                    {q.source === "ai" && q.is_approved && ", written by AI and approved"}
                  </span>
                  {isDraft && (
                    <>
                      <Link href={`/instructor/questions/${q.id}`} aria-label={`Edit question ${n + 1}`}>
                        Edit
                      </Link>
                      <form action={deleteQuestion.bind(null, assessment.id, q.id)}>
                        <SubmitButton
                          className={styles.linkButton}
                          aria-label={`Delete question ${n + 1}`}
                          confirmText={`Delete question ${n + 1}?`}
                        >
                          Delete
                        </SubmitButton>
                      </form>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
