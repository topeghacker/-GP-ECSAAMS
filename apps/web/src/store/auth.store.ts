'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthSession {
  accessToken: string;
  email: string;
  role: string;
}

interface AuthState extends Partial<AuthSession> {
  isAuthenticated: boolean;
  setSession: (session: AuthSession) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      setSession: (session) =>
        set({
          ...session,
          isAuthenticated: true,
        }),
      clearSession: () =>
        set({
          accessToken: undefined,
          email: undefined,
          role: undefined,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'gp-ecsaams-auth',
    },
  ),
);
