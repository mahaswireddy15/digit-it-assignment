import { StyleSheet, Text, View } from "react-native";
import { Card, Pill } from "@/components/ui";
import { colors } from "@/lib/theme";
import type { Answered, Detail } from "@/lib/types";

/** Score, topic breakdown, study recommendations and each answer, once results are released. */
export function Result({ detail }: { detail: Detail }) {
  const questions = (detail.questions ?? []) as Answered[];
  const topics = detail.topics ?? [];
  const weak = topics.filter((t) => t.isWeak);

  return (
    <View style={{ gap: 14 }}>
      <Card style={{ gap: 8 }}>
        <Text style={styles.score}>
          {detail.score} of {detail.total}
        </Text>
        <Pill label={detail.passed ? "Passed" : "Not passed"} tone={detail.passed ? "good" : "bad"} />
        <Text style={styles.muted}>{detail.pass_marks} needed to pass</Text>
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={styles.heading}>What to study next</Text>
        {weak.length === 0 ? (
          <Text style={styles.body}>You scored 50% or more in every topic, so there is nothing you need to revise.</Text>
        ) : (
          weak.map((t) => (
            <Text key={t.topic} style={styles.body}>
              Study <Text style={styles.bold}>{t.topic}</Text>: you scored {t.percent}% ({t.earned} of {t.total} marks).
            </Text>
          ))
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={styles.heading}>Score by topic</Text>
        {topics.map((t) => (
          <View key={t.topic} style={styles.topicRow}>
            <Text style={[styles.body, { flex: 1 }]}>{t.topic}</Text>
            <Text style={[styles.body, t.isWeak && { color: colors.danger }]}>
              {t.percent}% · {t.earned} of {t.total}
            </Text>
          </View>
        ))}
      </Card>

      <Text style={styles.heading}>Your answers</Text>
      {questions.map((q, n) => {
        const right = q.selected_option === q.correct_option;
        return (
          <Card key={q.id} style={{ gap: 8 }}>
            <Text style={styles.question}>
              {n + 1}. {q.text}
            </Text>
            {q.options.map((option, i) => {
              const correct = i === q.correct_option;
              const chosen = i === q.selected_option;
              return (
                <View
                  key={i}
                  style={[
                    styles.option,
                    correct && { backgroundColor: colors.successBg },
                    chosen && !correct && { backgroundColor: colors.dangerBg },
                  ]}
                >
                  <Text style={[styles.body, { flex: 1 }]}>{option}</Text>
                  {correct ? <Text style={[styles.tag, { color: colors.success }]}>Correct</Text> : null}
                  {chosen && !correct ? <Text style={[styles.tag, { color: colors.danger }]}>Your answer</Text> : null}
                  {chosen && correct ? <Text style={[styles.tag, { color: colors.success }]}>Your answer</Text> : null}
                </View>
              );
            })}
            {q.selected_option === null ? (
              <Text style={styles.muted}>You did not answer this question.</Text>
            ) : null}
            <Text style={styles.muted}>{right ? "Correct." : "Not correct."} {q.explanation}</Text>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  score: { fontSize: 32, fontWeight: "700", color: colors.ink },
  heading: { fontSize: 18, fontWeight: "700", color: colors.ink },
  body: { fontSize: 15, lineHeight: 22, color: colors.ink },
  bold: { fontWeight: "700" },
  muted: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  question: { fontSize: 16, fontWeight: "600", color: colors.ink, lineHeight: 22 },
  topicRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, padding: 10, backgroundColor: "#F7F9FB" },
  tag: { fontSize: 13, fontWeight: "700" },
});
