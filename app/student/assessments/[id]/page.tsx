import type { Metadata } from "next";
import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import { Recommendations, TopicScores } from "@/components/TopicReport";
import styles from "@/components/ui.module.css";
import { db } from "@/lib/db";
import {
  assessmentState,
  getAssessment,
  requireStudent,
  topicResults,
  type StudentAssessment,
} from "@/lib/student";
import { loadAttempt, startAttempt } from "../../actions";
import TestForm from "./TestForm";

export const metadata: Metadata = { title: "Assessment", description: "Take an assessment or view your result, with topic-wise feedback." };

// One address for the whole life of an assessment. What it shows depends only on the
// database, so refreshing or coming back later always lands in the right place.
export default async function StudentAssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStudent();
  const assessment = await getAssessment(user.id, (await params).id);
  const state = assessmentState(assessment);

  return (
    <>
      <Link href={`/student/courses/${assessment.course_id}`} className={styles.back}>{assessment.course}</Link>
      <div className={styles.pageHead}>
        <h1>{assessment.title}</h1>
      </div>
      {state === "open" && <Start assessment={assessment} />}
      {state === "in-progress" && <Test assessment={assessment} />}
      {state === "waiting" && (
        <p className={styles.success}>
          Your answers are submitted. Your score and the correct answers will appear here when your
          instructor releases the results.
        </p>
      )}
      {state === "closed" && (
        <p className={styles.muted}>
          This assessment is closed because its results are out. You did not attempt it.
        </p>
      )}
      {state === "released" && <Result assessment={assessment} studentId={user.id} />}
    </>
  );
}

function Start({ assessment: a }: { assessment: StudentAssessment }) {
  return (
    <section>
      <dl className={styles.facts}>
        <div>
          <dt>Questions</dt>
          <dd>{a.questions}</dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{a.duration_minutes} minutes</dd>
        </div>
        <div>
          <dt>To pass</dt>
          <dd>
            {a.pass_marks} of {a.marks} marks
          </dd>
        </div>
      </dl>
      {a.instructions && <p className={styles.notes}>{a.instructions}</p>}
      <ul className={styles.rules}>
        <li>You can take this assessment once.</li>
        <li>The timer starts when you press the button and keeps running if you refresh or leave.</li>
        <li>Your answers are saved as you choose them, and submitted for you when time runs out.</li>
      </ul>
      <form action={startAttempt.bind(null, a.id)}>
        <SubmitButton className={styles.primary}>Start assessment</SubmitButton>
      </form>
    </section>
  );
}

async function Test({ assessment }: { assessment: StudentAssessment }) {
  // The correct option is deliberately not selected: it must never reach the browser here.
  const [attempt, questions] = await Promise.all([
    loadAttempt(assessment.attempt_id!),
    db.query("SELECT id, text, options, marks FROM questions WHERE assessment_id = $1 ORDER BY id", [
      assessment.id,
    ]),
  ]);
  return (
    <TestForm
      attemptId={assessment.attempt_id!}
      questions={questions.rows}
      savedPicks={attempt?.picks ?? {}}
      remainingMs={attempt?.remainingMs ?? 0}
    />
  );
}

async function Result({ assessment: a, studentId }: { assessment: StudentAssessment; studentId: number }) {
  const [topics, questions] = await Promise.all([
    topicResults(studentId, a.id),
    db.query(
      `SELECT q.id, q.text, q.options, q.correct_option, q.explanation, q.marks, s.selected_option
         FROM questions q LEFT JOIN answers s ON s.question_id = q.id AND s.attempt_id = $2
        WHERE q.assessment_id = $1 ORDER BY q.id`,
      [a.id, a.attempt_id],
    ),
  ]);
  const passed = a.score! >= a.pass_marks;

  return (
    <>
      <section className={styles.score}>
        <strong>
          {a.score} of {a.marks}
        </strong>
        {passed ? "Passed" : "Not passed"}, {a.pass_marks} needed
      </section>

      <section className={styles.section}>
        <h2>What to study next</h2>
        <Recommendations topics={topics} />
      </section>
      <section className={styles.section}>
        <h2>Score by topic</h2>
        <TopicScores topics={topics} />
      </section>
      <section className={styles.section}>
        <h2>Your answers</h2>
        <ol className={styles.questions}>
          {questions.rows.map((q, n) => (
            <li key={q.id}>
              <p className={styles.questionText}>
                {n + 1}. {q.text}
              </p>
              <ol className={styles.options}>
                {q.options.map((option: string, i: number) => {
                  const correct = i === q.correct_option;
                  const chosen = i === q.selected_option;
                  return (
                    <li key={i} className={correct ? styles.correct : chosen ? styles.wrong : undefined}>
                      {option}
                      {correct && chosen && " (your answer, correct)"}
                      {correct && !chosen && " (correct answer)"}
                      {!correct && chosen && " (your answer)"}
                    </li>
                  );
                })}
              </ol>
              {q.explanation && <p className={styles.muted}>{q.explanation}</p>}
              <p className={styles.muted}>
                {q.selected_option === q.correct_option ? q.marks : 0} of {q.marks}{" "}
                {q.marks === 1 ? "mark" : "marks"}
                {q.selected_option === null && ", not answered"}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
