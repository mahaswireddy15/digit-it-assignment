import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>Learning Analytics</Text>
        <Text style={styles.title}>Student sign in</Text>
        <Text style={styles.lead}>Take your quizzes and assessments, and see what to study next.</Text>

        {error ? <Notice kind="error">{error}</Notice> : null}

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          placeholder="you@example.com"
          accessibilityLabel="Email"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
          autoComplete="password"
          accessibilityLabel="Password"
          onSubmitEditing={submit}
        />

        <View style={styles.actions}>
          <Button title={busy ? "Signing in…" : "Sign in"} onPress={submit} disabled={busy || !email || !password} />
        </View>
        <Text style={styles.help}>Accounts are created by your administrator.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.page },
  container: { padding: 24, paddingTop: 64, gap: 8 },
  brand: { color: colors.accent, fontWeight: "700", fontSize: 15 },
  title: { fontSize: 28, fontWeight: "700", color: colors.ink },
  lead: { color: colors.muted, fontSize: 16, lineHeight: 22, marginBottom: 12 },
  label: { marginTop: 10, fontSize: 15, fontWeight: "600", color: colors.ink },
  input: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
  },
  actions: { marginTop: 18 },
  help: { color: colors.muted, textAlign: "center", marginTop: 14, fontSize: 14 },
});
