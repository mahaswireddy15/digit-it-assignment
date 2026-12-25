import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { Notice, Pill, Loading } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ListItem } from "@/lib/types";
import { colors } from "@/lib/theme";

const STATE_LABEL: Record<ListItem["state"], { label: string; tone: "neutral" | "accent" | "good" | "bad" }> = {
  open: { label: "Not started", tone: "accent" },
  "in-progress": { label: "In progress", tone: "accent" },
  waiting: { label: "Submitted, awaiting results", tone: "neutral" },
  released: { label: "Results released", tone: "good" },
  closed: { label: "Closed", tone: "neutral" },
};

const TO_TAKE = ["open", "in-progress"];

function summary(item: ListItem): string {
  if (item.state === "released" && item.score !== null) {
    return `${item.score} of ${item.marks}, ${item.score >= item.pass_marks ? "passed" : "not passed"}`;
  }
  return STATE_LABEL[item.state].label;
}

export default function AssessmentList() {
  const { token, signOut } = useAuth();
  const [items, setItems] = useState<ListItem[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api<{ assessments: ListItem[] }>("/assessments", { token });
      setItems(data.assessments);
      setError("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return signOut();
      setError(err instanceof ApiError ? err.message : "Could not load your assessments.");
    } finally {
      setRefreshing(false);
    }
  }, [token, signOut]);

  // Reload each time the screen comes back into view, so results released meanwhile appear.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const sections = [
    { kind: "quiz" as const, title: "Quizzes" },
    { kind: "assessment" as const, title: "Assessments" },
  ].map(({ kind, title }) => {
    const mine = (items ?? []).filter((i) => i.kind === kind);
    const todo = mine.filter((i) => TO_TAKE.includes(i.state));
    const done = mine.filter((i) => !TO_TAKE.includes(i.state));
    return { title: `${title} (${mine.length})`, data: [...todo, ...done] };
  });

  if (items === null && !error) return <Loading />;

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={signOut} accessibilityRole="button" hitSlop={8}>
              <Text style={{ color: colors.accent, fontSize: 16, fontWeight: "600" }}>Sign out</Text>
            </Pressable>
          ),
        }}
      />
      <SectionList
        style={styles.list}
        contentContainerStyle={styles.content}
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={error ? <Notice kind="error">{error}</Notice> : undefined}
        ListEmptyComponent={<Text style={styles.empty}>Nothing assigned to you yet.</Text>}
        renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
        renderItem={({ item }) => {
          const tone = STATE_LABEL[item.state].tone;
          return (
            <Pressable
              onPress={() => router.push(`/assessment/${item.id}`)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
            >
              <View style={styles.rowTop}>
                <Text style={styles.rowTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Pill label={summary(item)} tone={item.state === "released" && item.score !== null && item.score >= item.pass_marks ? "good" : tone} />
              </View>
              <Text style={styles.rowMeta}>
                {item.course} · {item.duration_minutes} min · {item.questions} questions
              </Text>
            </Pressable>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.page },
  content: { padding: 16, paddingBottom: 40, gap: 10 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.ink, marginTop: 14, marginBottom: 6 },
  row: { backgroundColor: colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.line, gap: 6 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 10 },
  rowTitle: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.ink },
  rowMeta: { color: colors.muted, fontSize: 14 },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
});
