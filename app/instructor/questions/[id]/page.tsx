import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOwnAssessment, topicNames } from "@/lib/instructor";
import { parseId } from "@/lib/params";
import QuestionForm from "../QuestionForm";

export const metadata: Metadata = { title: "Edit question", description: "Edit a question, its options and its explanation." };

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("instructor");
  const { rows } = await db.query(
    `SELECT q.*, t.name AS topic FROM questions q JOIN topics t ON t.id = q.topic_id WHERE q.id = $1`,
    [parseId((await params).id)],
  );
  const q = rows[0];
  if (!q) notFound();
  const assessment = await getOwnAssessment(q.assessment_id); // not found unless they own it
  const back = `/instructor/assessments/${assessment.id}`;
  if (assessment.status !== "draft") redirect(back);

  const values: Record<string, string> = {
    text: q.text,
    topic: q.topic,
    difficulty: q.difficulty,
    marks: String(q.marks),
    explanation: q.explanation,
    correct: String(q.correct_option),
  };
  q.options.forEach((option: string, i: number) => (values[`option${i}`] = option));

  return (
    <>
      <Link href={back} className={styles.back}>{assessment.title}</Link>
      <div className={styles.pageHead}>
        <h1>Edit question</h1>
      </div>
      <QuestionForm
        assessmentId={assessment.id}
        topics={await topicNames(assessment.course_id)}
        question={{ id: q.id, values, needsApproval: !q.is_approved }}
      />
    </>
  );
}
