import { useCallback, useEffect, useState } from 'react';
import type { Project } from '../lib/types';
import { useAppStore } from '../store/useAppStore';

interface ProjectsState {
  projects: Project[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

export function useProjects(): ProjectsState {
  const client = useAppStore((s) => s.client);
  const pushToast = useAppStore((s) => s.pushToast);
  const setToken = useAppStore((s) => s.setToken);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!client) return;
    setLoading(true);
    setError(null);

    const collected: Project[] = [];
    let cursor: string | undefined;
    // Drain pagination so the dropdown shows every available project.
    for (let page = 0; page < 25; page++) {
      const result = await client.listProjects({ cursor, limit: 100 });
      if (!result.ok) {
        if (result.error.status === 401) {
          setToken(null);
          await window.electronAPI.clearToken();
        }
        setError(result.error.message);
        setLoading(false);
        if (result.error.status !== 401) {
          pushToast({ kind: 'error', text: result.error.message });
        }
        return;
      }
      collected.push(...result.data.items);
      if (!result.data.hasMore || !result.data.nextCursor) break;
      cursor = result.data.nextCursor;
    }

    setProjects(collected);
    setLoading(false);
  }, [client, pushToast, setToken]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { projects, loading, error, reload };
}
