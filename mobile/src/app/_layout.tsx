import { Stack, router, useSegments } from "expo-router";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

export default function RootLayout() {
  return (
    <AuthProvider>
      <Guard />
    </AuthProvider>
  );
}

/** Sends people to sign-in until they have a token, and away from sign-in once they do. */
function Guard() {
  const { token, loading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;
    const onLogin = segments[0] === "login";
    if (!token && !onLogin) router.replace("/login");
    if (token && onLogin) router.replace("/");
  }, [token, loading, segments]);

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.accent,
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: { color: colors.ink },
        contentStyle: { backgroundColor: colors.page },
      }}
    >
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="index" options={{ title: "My assessments" }} />
      <Stack.Screen name="assessment/[id]" options={{ title: "Assessment" }} />
    </Stack>
  );
}
