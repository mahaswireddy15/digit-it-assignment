import type { Metadata } from "next";
import Form from "next/form";
import AssessmentTable from "@/components/AssessmentTable";
import styles from "@/components/ui.module.css";
import { param, type SearchParams } from "@/lib/params";
import { assessmentState, listAssessments, requireStudent, type StudentAssessment } from "@/lib/student";

export const metadata: Metadata = { title: "Quizzes and assessments", description: "Quizzes and assessments you can take, with their status and results." };

const SECTIONS = [
  { kind: "quiz", heading: "Quizzes", empty: "No quizzes yet." },
  { kind: "assessment", heading: "Assessments", empty: "No assessments yet." },
] as const;

function Group({ title, items, emptyText }: { title: string; items: StudentAssessment[]; emptyText: string }) {
  return (
    <div>
      <h3>{title}</h3>
      {items.length > 0 ? (
        <AssessmentTable assessments={items} showCourse />
      ) : (
        <p className={styles.muted}>{emptyText}</p>
      )}
    </div>
  );
}

export default async function StudentAssessments({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireStudent();
  const q = param((await searchParams).q);
  const all = (await listAssessments(user.id)).filter((a) =>
    `${a.title} ${a.course}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <>
      <div className={styles.pageHead}>
        <h1>Quizzes and assessments</h1>
        <Form action="/student/assessments" className={styles.inlineSearch} key={q}>
          <input name="q" type="search" defaultValue={q} aria-label="Search quizzes and assessments" />
          <button type="submit" className={styles.secondary}>Search</button>
        </Form>
      </div>

      {SECTIONS.map(({ kind, heading, empty }) => {
        const items = all.filter((a) => a.kind === kind);
        const todo = items.filter((a) => ["open", "in-progress"].includes(assessmentState(a)));
        const past = items.filter((a) => !todo.includes(a));
        return (
          <section key={kind}>
            <h2>
              {heading} <span className={styles.muted}>({items.length})</span>
            </h2>
            {items.length === 0 && q ? (
              <p className={styles.muted}>Nothing matches this search.</p>
            ) : items.length === 0 ? (
              <p className={styles.muted}>{empty}</p>
            ) : (
              <>
                <Group title="To take" items={todo} emptyText="Nothing to take right now." />
                <Group title="Finished" items={past} emptyText="You have not finished any yet." />
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
