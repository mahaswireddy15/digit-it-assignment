import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { colors } from "@/lib/theme";

export function Button({
  title,
  onPress,
  disabled,
  variant = "primary",
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        (pressed || disabled) && { opacity: disabled ? 0.5 : 0.8 },
      ]}
    >
      <Text style={[styles.buttonText, primary ? styles.textOnAccent : { color: colors.ink }]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Notice({ kind, children }: { kind: "info" | "success" | "error"; children: ReactNode }) {
  const palette = {
    info: { bg: colors.warnBg, fg: "#5C4200" },
    success: { bg: colors.successBg, fg: colors.success },
    error: { bg: colors.dangerBg, fg: colors.danger },
  }[kind];
  return (
    <View accessibilityRole="alert" style={[styles.notice, { backgroundColor: palette.bg }]}>
      <Text style={[styles.noticeText, { color: palette.fg }]}>{children}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  );
}

export function Pill({ label, tone }: { label: string; tone: "neutral" | "accent" | "good" | "bad" }) {
  const palette = {
    neutral: { bg: "#E8ECF1", fg: colors.muted },
    accent: { bg: "#E3EBFB", fg: colors.accent },
    good: { bg: colors.successBg, fg: colors.success },
    bad: { bg: colors.dangerBg, fg: colors.danger },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.pillText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  button: { minHeight: 48, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  buttonPrimary: { backgroundColor: colors.accent },
  buttonSecondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  buttonText: { fontSize: 16, fontWeight: "600" },
  textOnAccent: { color: "#FFFFFF" },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.line },
  notice: { borderRadius: 10, padding: 12 },
  noticeText: { fontSize: 15, lineHeight: 21 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  pill: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 13, fontWeight: "600" },
});
