import { useEffect, useRef, useState } from "react";
import { Alert, AppState, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Button, Card } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { clock, colors } from "@/lib/theme";
import type { Detail, Question } from "@/lib/types";

type Picks = Record<number, number>;

const toPicks = (raw: Record<string, number> | undefined): Picks =>
  Object.fromEntries(Object.entries(raw ?? {}).map(([id, option]) => [Number(id), option]));

/**
 * The timed test. The countdown is only a display: the server holds the real deadline and
 * refuses answers after it. Answers are saved as the student picks them, so leaving the app
 * or losing signal does not lose them.
 */
export function TakeTest({
  detail,
  onFinished,
  onError,
}: {
  detail: Detail;
  onFinished: () => void;
  onError: (message: string) => void;
}) {
  const { token } = useAuth();
  const questions = (detail.questions ?? []) as Question[];
  const attemptId = detail.attempt_id!;

  const [picks, setPicks] = useState<Picks>(() => toPicks(detail.picks));
  const [seconds, setSeconds] = useState(Math.ceil((detail.remaining_ms ?? 0) / 1000));
  const [saveState, setSaveState] = useState<"saved" | "saving" | "failed">("saved");
  const [submitting, setSubmitting] = useState(false);

  const endsAt = useRef(0); // set when the countdown starts, not during render
  const startingMs = useRef(detail.remaining_ms ?? 0); // the server time when the test opened
  const picksRef = useRef<Picks>(picks);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittingRef = useRef(false);
  const mounted = useRef(true);

  async function submit(automatic = false) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await api(`/attempts/${attemptId}/submit`, {
        method: "POST",
        token,
        body: { picks: picksRef.current },
      });
      if (mounted.current) onFinished();
    } catch {
      submittingRef.current = false;
      if (!mounted.current) return;
      setSubmitting(false);
      onError(
        automatic
          ? "Time is up, but we could not send your answers. Check your connection and open the assessment again."
          : "We could not submit your answers. Check your connection and try again.",
      );
    }
  }

  // Keep the latest submit for the timer, which is set up only once.
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });

  // Countdown, ending the test automatically when time is up.
  useEffect(() => {
    endsAt.current = Date.now() + startingMs.current;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) {
        clearInterval(timer);
        submitRef.current(true);
      }
    }, 500);
    return () => clearInterval(timer);
  }, []);

  // Coming back to the app re-reads the server's time, so a locked phone cannot add minutes.
  useEffect(() => {
    const sub = AppState.addEventListener("change", async (state) => {
      if (state !== "active" || !token) return;
      try {
        const fresh = await api<Detail>(`/assessments/${detail.id}`, { token });
        if (fresh.state !== "in-progress") return onFinished();
        endsAt.current = Date.now() + (fresh.remaining_ms ?? 0);
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) onFinished();
      }
    });
    return () => sub.remove();
  }, [detail.id, token, onFinished]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  function scheduleSave() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveState("saving");
    saveTimer.current = setTimeout(async () => {
      try {
        await api(`/attempts/${attemptId}/answers`, { method: "POST", token, body: { picks: picksRef.current } });
        if (mounted.current) setSaveState("saved");
      } catch (err) {
        if (!mounted.current) return;
        if (err instanceof ApiError && err.status === 409) return onFinished(); // time is up
        setSaveState("failed");
      }
    }, 400);
  }

  function pick(questionId: number, option: number) {
    picksRef.current = { ...picksRef.current, [questionId]: option };
    setPicks(picksRef.current);
    scheduleSave();
  }

  function confirmSubmit() {
    const missing = questions.length - Object.keys(picksRef.current).length;
    const warning = missing > 0 ? `You have not answered ${missing} of ${questions.length} questions. ` : "";
    const message = `${warning}You cannot change your answers afterwards.`;
    // Alert does not open in the browser preview, so the browser's own dialog is used there.
    if (Platform.OS === "web") {
      if (window.confirm(`Submit answers? ${message}`)) submit();
      return;
    }
    Alert.alert("Submit answers?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Submit", style: "destructive", onPress: () => submit() },
    ]);
  }

  const answered = questions.filter((q) => picks[q.id] !== undefined).length;
  const locked = submitting || seconds === 0;
  const saveLabel = { saved: answered > 0 ? "Answers saved" : "", saving: "Saving…", failed: "Not saved. Trying again…" }[saveState];

  return (
    <View style={{ gap: 12 }}>
      <Card style={styles.bar}>
        <Text
          accessibilityRole="timer"
          style={[styles.timer, seconds <= 60 && { color: colors.danger }]}
        >
          {clock(seconds)} left
        </Text>
        <Text style={styles.muted}>
          {answered} of {questions.length} answered
        </Text>
        <Text style={styles.muted} accessibilityLiveRegion="polite">
          {saveLabel}
        </Text>
      </Card>

      {questions.map((q, n) => (
        <Card key={q.id} style={{ gap: 10 }}>
          <Text style={styles.question}>
            {n + 1}. {q.text}
          </Text>
          <Text style={styles.muted}>
            {q.marks} {q.marks === 1 ? "mark" : "marks"}
          </Text>
          {q.options.map((option, i) => {
            const selected = picks[q.id] === i;
            return (
              <Pressable
                key={i}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled: locked }}
                accessibilityLabel={option}
                disabled={locked}
                onPress={() => pick(q.id, i)}
                style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && { opacity: 0.8 }]}
              >
                <View style={[styles.radio, selected && styles.radioOn]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <Text style={styles.optionText}>{option}</Text>
              </Pressable>
            );
          })}
        </Card>
      ))}

      <Button title={submitting ? "Submitting…" : "Submit answers"} onPress={confirmSubmit} disabled={locked} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, padding: 12 },
  timer: { fontSize: 18, fontWeight: "700", color: colors.ink, fontVariant: ["tabular-nums"] },
  muted: { color: colors.muted, fontSize: 14 },
  question: { fontSize: 16, fontWeight: "600", color: colors.ink, lineHeight: 22 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  optionSelected: { borderColor: colors.accent, backgroundColor: "#EEF3FD" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.muted, alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: colors.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  optionText: { flex: 1, fontSize: 15, color: colors.ink },
});
