import { create } from 'zustand';
import { CapyApiClient } from '../lib/capyApi';

export interface ToastMessage {
  id: number;
  kind: 'error' | 'info' | 'success';
  text: string;
}

interface AppState {
  token: string | null;
  bootstrapped: boolean;
  client: CapyApiClient | null;
  activeProjectId: string | null;
  activeThreadId: string | null;
  toasts: ToastMessage[];
  taskPanelOpen: boolean;
  setToken: (token: string | null) => void;
  setBootstrapped: (value: boolean) => void;
  setActiveProject: (projectId: string | null) => void;
  setActiveThread: (threadId: string | null) => void;
  toggleTaskPanel: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: number) => void;
}

const ACTIVE_PROJECT_KEY = 'capy.activeProjectId';

function readActiveProject(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

function writeActiveProject(value: string | null): void {
  try {
    if (value) {
      window.localStorage.setItem(ACTIVE_PROJECT_KEY, value);
    } else {
      window.localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  } catch {
    /* ignore quota / disabled storage */
  }
}

let toastSeq = 0;

export const useAppStore = create<AppState>((set) => ({
  token: null,
  bootstrapped: false,
  client: null,
  activeProjectId: readActiveProject(),
  activeThreadId: null,
  toasts: [],
  taskPanelOpen: true,

  setToken(token) {
    set({
      token,
      client: token
        ? new CapyApiClient(token, {
            onUnauthorized: () => {
              // Centralized auth eviction: any hook that gets a 401 funnels
              // through here exactly once per client instance, so we don't
              // need to duplicate this logic in every call-site.
              void window.electronAPI.clearToken();
              useAppStore.getState().setToken(null);
            },
          })
        : null,
      // Clear thread selection on auth change; project selection is restored.
      activeThreadId: null,
    });
  },

  setBootstrapped(value) {
    set({ bootstrapped: value });
  },

  setActiveProject(projectId) {
    writeActiveProject(projectId);
    set({ activeProjectId: projectId, activeThreadId: null });
  },

  setActiveThread(threadId) {
    set({ activeThreadId: threadId });
  },

  toggleTaskPanel() {
    set((state) => ({ taskPanelOpen: !state.taskPanelOpen }));
  },

  pushToast(toast) {
    const id = ++toastSeq;
    set((state) => ({ toasts: [...state.toasts, { id, ...toast }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },

  dismissToast(id) {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));

export function useApiClient(): CapyApiClient | null {
  return useAppStore((state) => state.client);
}
