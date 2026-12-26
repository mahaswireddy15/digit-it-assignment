import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import styles from "@/components/ui.module.css";
import { db } from "@/lib/db";
import { getOwnAssessment, topicNames } from "@/lib/instructor";
import GenerateForm from "./GenerateForm";

export const metadata: Metadata = { title: "Generate questions", description: "Generate multiple-choice questions for an assessment from your course materials." };
export const maxDuration = 60; // seconds the host should allow for the AI's reply

export default async function GeneratePage({ params }: { params: Promise<{ id: string }> }) {
  const assessment = await getOwnAssessment((await params).id);
  const back = `/instructor/assessments/${assessment.id}`;
  if (assessment.status !== "draft") redirect(back);

  // A material that is only a web link has nothing the AI can read.
  const { rows: materials } = await db.query(
    `SELECT m.id, m.title, t.name AS topic FROM materials m JOIN topics t ON t.id = m.topic_id
      WHERE m.course_id = $1 AND (m.notes <> '' OR m.file_name IS NOT NULL) ORDER BY m.title`,
    [assessment.course_id],
  );

  const { rows: [{ n: existing }] } = await db.query(
    "SELECT count(*)::int AS n FROM questions WHERE assessment_id = $1",
    [assessment.id],
  );

  return (
    <>
      <Link href={back} className={styles.back}>{assessment.title}</Link>
      <div className={styles.pageHead}>
        <div>
          <h1>Generate questions with AI</h1>
          <p className={styles.muted}>
            The questions are added to your draft for review. Students never see one you have not approved.
          </p>
        </div>
      </div>
      <GenerateForm
        assessmentId={assessment.id}
        backHref={back}
        topics={await topicNames(assessment.course_id)}
        materials={materials}
        existing={existing}
      />
    </>
  );
}
