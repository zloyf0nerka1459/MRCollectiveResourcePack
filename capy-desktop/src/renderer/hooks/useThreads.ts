import { useCallback, useEffect, useRef, useState } from 'react';
import type { Thread } from '../lib/types';
import { useAppStore } from '../store/useAppStore';

interface ThreadsState {
  threads: Thread[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  reload: () => Promise<void>;
}

const PAGE_SIZE = 20;

export function useThreads(projectId: string | null): ThreadsState {
  const client = useAppStore((s) => s.client);
  const pushToast = useAppStore((s) => s.pushToast);

  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  // Track the project a request was issued for so a late response from a
  // previous project doesn't overwrite freshly switched state.
  const fetchTokenRef = useRef(0);

  const reload = useCallback(async () => {
    if (!client || !projectId) {
      setThreads([]);
      setHasMore(false);
      setNextCursor(null);
      return;
    }
    const myToken = ++fetchTokenRef.current;
    setLoading(true);
    setError(null);

    const result = await client.listThreads({ projectId, limit: PAGE_SIZE });
    if (myToken !== fetchTokenRef.current) return;

    if (!result.ok) {
      // 401 handled centrally by the client; suppress its toast so the
      // imminent redirect to login isn't accompanied by a spurious error.
      if (result.error.status !== 401) {
        pushToast({ kind: 'error', text: result.error.message });
      }
      setError(result.error.message);
      setLoading(false);
      return;
    }

    setThreads(result.data.items);
    setNextCursor(result.data.nextCursor);
    setHasMore(result.data.hasMore);
    setLoading(false);
  }, [client, projectId, pushToast]);

  const loadMore = useCallback(async () => {
    if (!client || !projectId || !nextCursor || !hasMore) return;
    const myToken = ++fetchTokenRef.current;
    const result = await client.listThreads({
      projectId,
      cursor: nextCursor,
      limit: PAGE_SIZE,
    });
    if (myToken !== fetchTokenRef.current) return;
    if (!result.ok) {
      if (result.error.status !== 401) {
        pushToast({ kind: 'error', text: result.error.message });
      }
      return;
    }
    setThreads((existing) => {
      const seen = new Set(existing.map((t) => t.id));
      const merged = [...existing];
      for (const item of result.data.items) {
        if (!seen.has(item.id)) {
          merged.push(item);
          seen.add(item.id);
        }
      }
      return merged;
    });
    setNextCursor(result.data.nextCursor);
    setHasMore(result.data.hasMore);
  }, [client, hasMore, nextCursor, projectId, pushToast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { threads, loading, error, hasMore, loadMore, reload };
}
