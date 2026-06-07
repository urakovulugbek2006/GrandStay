import { create } from "zustand";
import type { AuthUser, Role } from "@/types";

// Staff and guest sessions are stored under separate keys so being signed in
// to the staff portal and the guest site at the same time no longer overwrite
// each other.
type Namespace = "guest" | "staff";

function nsForPath(): Namespace {
  if (typeof window === "undefined") return "staff";
  return window.location.pathname.startsWith("/guest") ? "guest" : "staff";
}

function nsForRole(role: Role | string): Namespace {
  return role === "Client" ? "guest" : "staff";
}

const tokenKey = (n: Namespace) => `hotelos_${n}_token`;
const userKey = (n: Namespace) => `hotelos_${n}_user`;

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  setUser: (user: AuthUser) => void;
  clearUser: () => void;
  hydrate: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,

  setUser: (user) => {
    const n = nsForRole(user.role);
    localStorage.setItem(tokenKey(n), user.token);
    localStorage.setItem(userKey(n), JSON.stringify(user));
    set({ user });
  },

  clearUser: () => {
    const n = nsForPath();
    localStorage.removeItem(tokenKey(n));
    localStorage.removeItem(userKey(n));
    set({ user: null });
  },

  hydrate: () => {
    try {
      const n = nsForPath();
      const raw = localStorage.getItem(userKey(n));
      if (raw) {
        const user: AuthUser = JSON.parse(raw);
        const expired = new Date(user.expiresAt) < new Date();
        if (!expired) {
          set({ user, isLoading: false });
          return;
        }
      }
    } catch {
      // ignore corrupt storage
    }
    set({ user: null, isLoading: false });
  },

  hasRole: (...roles) => {
    const { user } = get();
    return user !== null && roles.includes(user.role);
  },
}));