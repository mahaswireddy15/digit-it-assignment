import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Card, Loading, Notice, Pill } from "@/components/ui";
import { Result } from "@/components/Result";
import { TakeTest } from "@/components/TakeTest";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Detail } from "@/lib/types";
import { colors } from "@/lib/theme";

export default function AssessmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, signOut } = useAuth();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setDetail(await api<Detail>(`/assessments/${id}`, { token }));
      setError("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return signOut();
      setError(err instanceof ApiError ? err.message : "Could not load this assessment.");
    }
  }, [id, token, signOut]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function start() {
    if (!token || !detail || starting) return;
    setStarting(true);
    try {
      await api(`/assessments/${detail.id}/start`, { method: "POST", token });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  if (!detail) {
    return error ? (
      <View style={styles.pad}>
        <Notice kind="error">{error}</Notice>
      </View>
    ) : (
      <Loading />
    );
  }

  const kindLabel = detail.kind === "quiz" ? "Quiz" : "Assessment";

  return (
    <>
      <Stack.Screen options={{ title: detail.title }} />
      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <Text style={styles.course}>{detail.course}</Text>
        <Text style={styles.title}>{detail.title}</Text>
        <View style={styles.pills}>
          <Pill label={kindLabel} tone="accent" />
        </View>

        {detail.state === "open" && (
          <Card style={{ gap: 14 }}>
            <View style={styles.facts}>
              <Fact label="Questions" value={String(detail.question_count)} />
              <Fact label="Duration" value={`${detail.duration_minutes} min`} />
              <Fact label="To pass" value={`${detail.pass_marks} of ${detail.marks} marks`} />
            </View>
            {detail.instructions ? <Text style={styles.body}>{detail.instructions}</Text> : null}
            <Text style={styles.body}>
              You can take this once. The timer starts when you press the button and keeps running if you leave
              the app. Answers are saved as you choose them.
            </Text>
            <Button title={starting ? "Starting…" : "Start"} onPress={start} disabled={starting} />
          </Card>
        )}

        {detail.state === "in-progress" && detail.attempt_id ? (
          <TakeTest key={detail.attempt_id} detail={detail} onFinished={load} onError={setError} />
        ) : null}

        {detail.state === "waiting" && (
          <Notice kind="success">
            Your answers are submitted. Your score and the correct answers will appear here when your instructor
            releases the results.
          </Notice>
        )}

        {detail.state === "closed" && (
          <Notice kind="info">This assessment is closed because its results are out. You did not attempt it.</Notice>
        )}

        {detail.state === "released" && <Result detail={detail} />}
      </ScrollView>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 14, backgroundColor: colors.page },
  pad: { padding: 16 },
  course: { color: colors.muted, fontSize: 15 },
  title: { fontSize: 24, fontWeight: "700", color: colors.ink },
  pills: { flexDirection: "row", gap: 8 },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  fact: { minWidth: 96, flexGrow: 1 },
  factLabel: { color: colors.muted, fontSize: 13 },
  factValue: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  body: { color: colors.ink, fontSize: 15, lineHeight: 22 },
});
