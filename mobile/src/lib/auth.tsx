import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "./api";
import { clearToken, loadToken, saveToken } from "./session";

type User = { id: number; name: string; email: string };
type AuthValue = {
  token: string | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadToken()
      .then((stored) => setToken(stored))
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await api<{ token: string; user: User }>("/login", {
      method: "POST",
      body: { email, password },
    });
    await saveToken(result.token);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const signOut = useCallback(async () => {
    const current = token;
    await clearToken();
    setToken(null);
    setUser(null);
    if (current) await api("/logout", { method: "POST", token: current }).catch(() => undefined);
  }, [token]);

  const value = useMemo(() => ({ token, user, loading, signIn, signOut }), [token, user, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
