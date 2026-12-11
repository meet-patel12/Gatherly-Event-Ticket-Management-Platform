import { create } from "zustand";

export type User = {
  id: number;
  name: string;
  email: string;
  role: "attendee" | "organizer" | "admin";
  avatarUrl?: string | null;
  isEmailVerified?: boolean;
  mfaEnabled?: boolean;
};

type AuthState = {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
};

// Keep authenticated user metadata strictly in memory; HttpOnly cookies hold session authority
export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  logout: () => set({ user: null }),
}));
