'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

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

export type AuthPersistenceMode = 'local' | 'session';

export const AUTH_STORAGE_KEY = 'gp-ecsaams-auth';
const AUTH_STORAGE_MODE_KEY = 'gp-ecsaams-auth-mode';

const getPersistenceMode = (): AuthPersistenceMode => {
  if (typeof window === 'undefined') {
    return 'local';
  }

  return window.sessionStorage.getItem(AUTH_STORAGE_MODE_KEY) === 'session' ? 'session' : 'local';
};

export const setAuthPersistenceMode = (mode: AuthPersistenceMode) => {
  if (typeof window === 'undefined') {
    return;
  }

  if (mode === 'session') {
    window.sessionStorage.setItem(AUTH_STORAGE_MODE_KEY, 'session');
    window.localStorage.removeItem(AUTH_STORAGE_MODE_KEY);
    return;
  }

  window.localStorage.setItem(AUTH_STORAGE_MODE_KEY, 'local');
  window.sessionStorage.removeItem(AUTH_STORAGE_MODE_KEY);
};

const authStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.sessionStorage.getItem(name) ?? window.localStorage.getItem(name);
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') {
      return;
    }

    if (getPersistenceMode() === 'session') {
      window.sessionStorage.setItem(name, value);
      window.localStorage.removeItem(name);
      return;
    }

    window.localStorage.setItem(name, value);
    window.sessionStorage.removeItem(name);
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.removeItem(name);
    window.sessionStorage.removeItem(name);
    window.localStorage.removeItem(AUTH_STORAGE_MODE_KEY);
    window.sessionStorage.removeItem(AUTH_STORAGE_MODE_KEY);
  },
};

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
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => authStorage),
    },
  ),
);
