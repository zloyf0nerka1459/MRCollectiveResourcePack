import { useCallback, useEffect, useRef, useState } from 'react';
import type { Message, Thread } from '../lib/types';
import { useAppStore } from '../store/useAppStore';

interface MessagesState {
  messages: Message[];
  thread: Thread | null;
  loading: boolean;
  sending: boolean;
  error: string | null;
  send: (text: string) => Promise<boolean>;
  stop: () => Promise<void>;
  refetch: () => Promise<void>;
}

const RUNNING_INTERVAL = 3000;
const IDLE_INTERVAL = 20000;

export function useMessages(threadId: string | null): MessagesState {
  const client = useAppStore((s) => s.client);
  const pushToast = useAppStore((s) => s.pushToast);
  const setToken = useAppStore((s) => s.setToken);

  const [messages, setMessages] = useState<Message[]>([]);
  const [thread, setThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchTokenRef = useRef(0);

  const fetchAll = useCallback(
    async (signal?: AbortSignal): Promise<{ thread: Thread | null }> => {
      if (!client || !threadId) {
        return { thread: null };
      }
      const [threadResult, messagesResult] = await Promise.all([
        client.getThread(threadId),
        client.listMessages(threadId, { limit: 100 }),
      ]);
      if (signal?.aborted) return { thread: null };

      if (!threadResult.ok) {
        if (threadResult.error.status === 401) {
          setToken(null);
          await window.electronAPI.clearToken();
        } else {
          pushToast({ kind: 'error', text: threadResult.error.message });
        }
        setError(threadResult.error.message);
        return { thread: null };
      }
      if (!messagesResult.ok) {
        if (messagesResult.error.status === 401) {
          setToken(null);
          await window.electronAPI.clearToken();
        } else {
          pushToast({ kind: 'error', text: messagesResult.error.message });
        }
        setError(messagesResult.error.message);
        return { thread: threadResult.data };
      }

      // The API returns most-recent-first, but the UI expects oldest at top.
      const ordered = [...messagesResult.data.items].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      );
      setMessages(ordered);
      setThread(threadResult.data);
      setError(null);
      return { thread: threadResult.data };
    },
    [client, threadId, pushToast, setToken],
  );

  // Initial load on thread change.
  useEffect(() => {
    if (!threadId) {
      setMessages([]);
      setThread(null);
      return;
    }
    const ac = new AbortController();
    const myToken = ++fetchTokenRef.current;
    setLoading(true);
    void fetchAll(ac.signal).finally(() => {
      if (myToken === fetchTokenRef.current) {
        setLoading(false);
      }
    });
    return () => ac.abort();
  }, [threadId, fetchAll]);

  // Polling — pause when window is hidden, adapt interval to run state.
  useEffect(() => {
    if (!threadId || !client) return;

    let timer: number | null = null;
    let cancelled = false;

    const tick = async (): Promise<void> => {
      if (cancelled) return;
      if (document.hidden) {
        schedule();
        return;
      }
      const { thread: latest } = await fetchAll();
      if (cancelled) return;
      const interval =
        latest?.runState === 'running' ? RUNNING_INTERVAL : IDLE_INTERVAL;
      timer = window.setTimeout(tick, interval);
    };

    const schedule = (): void => {
      const interval =
        thread?.runState === 'running' ? RUNNING_INTERVAL : IDLE_INTERVAL;
      timer = window.setTimeout(tick, interval);
    };

    schedule();

    const onVisibility = (): void => {
      if (!document.hidden) {
        if (timer !== null) window.clearTimeout(timer);
        void tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [threadId, client, fetchAll, thread?.runState]);

  const send = useCallback(
    async (text: string): Promise<boolean> => {
      if (!client || !threadId) return false;
      const trimmed = text.trim();
      if (!trimmed) return false;
      setSending(true);
      const result = await client.sendMessage(threadId, trimmed);
      setSending(false);
      if (!result.ok) {
        if (result.error.status === 401) {
          setToken(null);
          await window.electronAPI.clearToken();
        } else {
          pushToast({ kind: 'error', text: result.error.message });
        }
        return false;
      }
      await fetchAll();
      return true;
    },
    [client, threadId, fetchAll, pushToast, setToken],
  );

  const stop = useCallback(async () => {
    if (!client || !threadId) return;
    const result = await client.stopThread(threadId);
    if (!result.ok) {
      pushToast({ kind: 'error', text: result.error.message });
      return;
    }
    pushToast({ kind: 'info', text: 'Stop signal sent.' });
    await fetchAll();
  }, [client, threadId, fetchAll, pushToast]);

  const refetch = useCallback(async () => {
    await fetchAll();
  }, [fetchAll]);

  return { messages, thread, loading, sending, error, send, stop, refetch };
}
