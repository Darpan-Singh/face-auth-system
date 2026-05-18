import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { jwtDecode } from "jwt-decode";
import type { AuthUser, TokenResponse } from "../types";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  login: (resp: TokenResponse) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function parseToken(token: string): AuthUser | null {
  try {
    const decoded = jwtDecode<AuthUser>(token);
    if (decoded.exp * 1000 < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem("access_token")
  );
  const [user, setUser] = useState<AuthUser | null>(() => {
    const t = localStorage.getItem("access_token");
    return t ? parseToken(t) : null;
  });

  const login = useCallback((resp: TokenResponse) => {
    localStorage.setItem("access_token", resp.access_token);
    setToken(resp.access_token);
    setUser(parseToken(resp.access_token));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("access_token");
    setToken(null);
    setUser(null);
  }, []);

  // Auto-logout on token expiry
  useEffect(() => {
    if (!user) return;
    const ms = user.exp * 1000 - Date.now();
    if (ms <= 0) { logout(); return; }
    const timer = setTimeout(logout, ms);
    return () => clearTimeout(timer);
  }, [user, logout]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
