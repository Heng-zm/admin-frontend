import { create } from 'zustand';
import type { AuthUser } from '../types/api';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  hydrated: boolean;
  setUser: (user: AuthUser | null) => void;
  clear: () => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  hydrated: false,
  setUser: (user) => set({ user, isAuthenticated: Boolean(user), hydrated: true }),
  clear: () => set({ user: null, isAuthenticated: false, hydrated: true }),
  setHydrated: (hydrated) => set({ hydrated }),
}));

export function useAuth() {
  return useAuthStore();
}
