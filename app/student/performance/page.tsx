import type { Metadata } from "next";
import AssessmentTable from "@/components/AssessmentTable";
import { Recommendations, TopicScores } from "@/components/TopicReport";
import styles from "@/components/ui.module.css";
import { assessmentState, listAssessments, requireStudent, topicResults } from "@/lib/student";

export const metadata: Metadata = { title: "Performance", description: "Your scores and topic-wise performance, with study recommendations." };

export default async function StudentPerformance() {
  const user = await requireStudent();
  const [assessments, topics] = await Promise.all([listAssessments(user.id), topicResults(user.id)]);
  const released = assessments.filter((a) => assessmentState(a) === "released");

  return (
    <>
      <div className={styles.pageHead}>
        <h1>Performance</h1>
      </div>
      {released.length === 0 ? (
        <section>
          <p className={styles.muted}>Your scores appear here once an instructor releases your first result.</p>
        </section>
      ) : (
        <>
          <section>
            <h2>Results</h2>
            <AssessmentTable assessments={released} showCourse />
          </section>
          <section>
            <h2>Performance by topic</h2>
            <TopicScores topics={topics} showCourse />
          </section>
          <section>
            <h2>What to study next</h2>
            <Recommendations topics={topics} />
          </section>
        </>
      )}
    </>
  );
}
