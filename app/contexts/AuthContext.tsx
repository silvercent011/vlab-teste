import { createContext, useContext, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export function readUserCookie(): User | null {
  try {
    const match = document.cookie.match(/(?:^|;\s*)user_info=([^;]*)/);
    const raw = match?.[1] ?? null;
    if (raw == null) return null;
    return JSON.parse(decodeURIComponent(raw));
  } catch {
    return null;
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => readUserCookie());

  async function login(email: string, password: string) {
    await api.post("/auth/login", { email, password });
    // After login, server has set cookies — read the readable one for display
    setUser(readUserCookie());
  }

  async function logout() {
    await api.post("/auth/logout", {});
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: user !== null, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
