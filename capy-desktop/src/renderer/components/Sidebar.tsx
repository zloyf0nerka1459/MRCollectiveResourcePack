import { useState } from 'react';
import type { Project, Thread } from '../lib/types';
import { firstLine, formatRelativeTime, threadTitle, truncate } from '../lib/format';
import { useAppStore } from '../store/useAppStore';

interface SidebarProps {
  projects: Project[];
  projectsLoading: boolean;
  threads: Thread[];
  threadsLoading: boolean;
  hasMoreThreads: boolean;
  onLoadMoreThreads: () => void;
  onNewThread: () => void;
  onLogout: () => void;
}

export function Sidebar({
  projects,
  projectsLoading,
  threads,
  threadsLoading,
  hasMoreThreads,
  onLoadMoreThreads,
  onNewThread,
  onLogout,
}: SidebarProps): JSX.Element {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const activeThreadId = useAppStore((s) => s.activeThreadId);
  const setActiveProject = useAppStore((s) => s.setActiveProject);
  const setActiveThread = useAppStore((s) => s.setActiveThread);
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  return (
    <aside className="flex h-full w-[280px] shrink-0 flex-col border-r border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Capy Desktop
          </div>
          <div className="text-[11px] text-zinc-500">v0.1.0</div>
        </div>
        {confirmingLogout ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onLogout}
              className="rounded-md border border-red-500/40 bg-red-500/10 px-2 py-1 text-[11px] font-medium text-red-200 transition hover:bg-red-500/20"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmingLogout(false)}
              className="rounded-md border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 transition hover:border-zinc-500"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingLogout(true)}
            className="rounded-md border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100"
          >
            Log out
          </button>
        )}
      </div>

      <div className="border-b border-zinc-800 px-3 py-3">
        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
          Project
        </label>
        <select
          value={activeProjectId ?? ''}
          onChange={(e) => setActiveProject(e.target.value || null)}
          disabled={projectsLoading || projects.length === 0}
          className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm text-zinc-100 outline-none transition focus:border-emerald-500 disabled:opacity-50"
        >
          {projects.length === 0 ? (
            <option value="">
              {projectsLoading ? 'Loading…' : 'No projects'}
            </option>
          ) : (
            <>
              <option value="">Select a project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {projectLabel(p)}
                </option>
              ))}
            </>
          )}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {!activeProjectId ? (
          <div className="px-3 py-6 text-center text-xs text-zinc-500">
            Pick a project to see threads.
          </div>
        ) : threadsLoading && threads.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-zinc-500">
            Loading threads…
          </div>
        ) : threads.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-zinc-500">
            No threads yet. Use the button below to start one.
          </div>
        ) : (
          <ul className="flex flex-col gap-1">
            {threads.map((thread) => {
              const active = thread.id === activeThreadId;
              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => setActiveThread(thread.id)}
                    className={
                      'w-full rounded-md px-3 py-2 text-left transition ' +
                      (active
                        ? 'bg-emerald-500/15 text-zinc-50'
                        : 'text-zinc-300 hover:bg-zinc-900')
                    }
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          'h-1.5 w-1.5 shrink-0 rounded-full ' +
                          dotColor(thread.runState)
                        }
                        title={thread.runState}
                      />
                      <span className="truncate text-sm font-medium">
                        {threadTitle(thread.title)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-zinc-500">
                      <span className="truncate">
                        {truncate(firstLine(thread.runState), 32)}
                        {thread.tasks.length > 0
                          ? ` · ${thread.tasks.length} task${thread.tasks.length === 1 ? '' : 's'}`
                          : ''}
                      </span>
                      <span title={thread.updatedAt}>
                        {formatRelativeTime(thread.updatedAt)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
            {hasMoreThreads ? (
              <li>
                <button
                  type="button"
                  onClick={onLoadMoreThreads}
                  className="w-full rounded-md px-3 py-2 text-center text-xs text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200"
                >
                  Load more…
                </button>
              </li>
            ) : null}
          </ul>
        )}
      </div>

      <div className="border-t border-zinc-800 p-3">
        <button
          type="button"
          onClick={onNewThread}
          disabled={!activeProjectId}
          className="w-full rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500"
        >
          + New thread
        </button>
      </div>
    </aside>
  );
}

function projectLabel(project: Project): string {
  const repo = project.repos[0];
  if (repo) return `${project.name} · ${repo.repoFullName}`;
  return project.name;
}

function dotColor(state: string): string {
  switch (state) {
    case 'running':
      return 'bg-emerald-400';
    case 'waiting':
    case 'queued':
      return 'bg-amber-400';
    case 'blocked':
      return 'bg-red-400';
    case 'archived':
      return 'bg-zinc-600';
    default:
      return 'bg-zinc-400';
  }
}
