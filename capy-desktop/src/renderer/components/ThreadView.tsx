import { useRef, useEffect } from 'react';
import type { Message, Thread } from '../lib/types';
import { formatRelativeTime, threadTitle } from '../lib/format';
import { MessageBubble } from './MessageBubble';
import { ComposeBox } from './ComposeBox';
import { EmptyState } from './EmptyState';
import { useAppStore } from '../store/useAppStore';

interface ThreadViewProps {
  thread: Thread | null;
  messages: Message[];
  loading: boolean;
  sending: boolean;
  onSend: (text: string) => Promise<boolean>;
  onStop: () => Promise<void>;
}

export function ThreadView({
  thread,
  messages,
  loading,
  sending,
  onSend,
  onStop,
}: ThreadViewProps): JSX.Element {
  const taskPanelOpen = useAppStore((s) => s.taskPanelOpen);
  const toggleTaskPanel = useAppStore((s) => s.toggleTaskPanel);
  const scrollerRef = useRef<HTMLDivElement>(null);
  // Stay pinned to the bottom unless the user scrolls up to read history.
  const stickToBottomRef = useRef(true);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onScroll = (): void => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      stickToBottomRef.current = distance < 80;
    };
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const isRunning = thread?.runState === 'running';

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-900/40 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-zinc-100">
            {thread ? threadTitle(thread.title) : 'Loading…'}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500">
            {thread ? <RunStateBadge state={thread.runState} /> : null}
            {thread ? (
              <span title={thread.updatedAt}>
                Updated {formatRelativeTime(thread.updatedAt)}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isRunning ? (
            <button
              type="button"
              onClick={() => void onStop()}
              className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
            >
              Stop
            </button>
          ) : null}
          <button
            type="button"
            onClick={toggleTaskPanel}
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100"
          >
            {taskPanelOpen ? 'Hide tasks' : 'Show tasks'}
          </button>
        </div>
      </header>

      <div ref={scrollerRef} className="flex-1 overflow-y-auto px-4 py-4">
        {loading && messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            Loading messages…
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            body="Send the first message to get Capy started."
          />
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-3">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </div>
        )}
      </div>

      <ComposeBox
        onSend={onSend}
        sending={sending}
        disabled={!thread}
        placeholder={
          thread?.runState === 'archived'
            ? 'Thread archived — read only.'
            : 'Message Capy…'
        }
      />
    </div>
  );
}

function RunStateBadge({ state }: { state: string }): JSX.Element {
  const tone =
    state === 'running'
      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
      : state === 'archived'
        ? 'border-zinc-700 bg-zinc-800/60 text-zinc-400'
        : state === 'blocked'
          ? 'border-red-500/40 bg-red-500/10 text-red-300'
          : state === 'waiting' || state === 'queued'
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
            : 'border-zinc-700 bg-zinc-800 text-zinc-300';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${tone}`}
    >
      {state}
    </span>
  );
}
