import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import QuestionForm from "@/app/instructor/questions/QuestionForm";
import styles from "@/components/ui.module.css";
import { getOwnAssessment, topicNames } from "@/lib/instructor";

export const metadata: Metadata = { title: "Add question", description: "Add a multiple-choice question to this assessment." };

export default async function NewQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const assessment = await getOwnAssessment((await params).id);
  const back = `/instructor/assessments/${assessment.id}`;
  if (assessment.status !== "draft") redirect(back);
  return (
    <>
      <Link href={back} className={styles.back}>{assessment.title}</Link>
      <div className={styles.pageHead}>
        <h1>Add question</h1>
      </div>
      <QuestionForm assessmentId={assessment.id} topics={await topicNames(assessment.course_id)} />
    </>
  );
}
