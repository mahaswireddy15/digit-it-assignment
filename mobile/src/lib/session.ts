import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// The sign-in token is kept in the phone's secure storage. The browser preview, which has
// no secure storage, uses localStorage instead.
const KEY = "learning-analytics-token";

export async function loadToken(): Promise<string | null> {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(KEY) ?? null;
  return SecureStore.getItemAsync(KEY);
}

export async function saveToken(token: string): Promise<void> {
  if (Platform.OS === "web") return globalThis.localStorage?.setItem(KEY, token);
  await SecureStore.setItemAsync(KEY, token);
}

export async function clearToken(): Promise<void> {
  if (Platform.OS === "web") return globalThis.localStorage?.removeItem(KEY);
  await SecureStore.deleteItemAsync(KEY);
}
