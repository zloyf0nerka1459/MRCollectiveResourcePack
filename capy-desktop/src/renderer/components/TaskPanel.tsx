import { useThreadTasks } from '../hooks/useTasks';
import type { Thread } from '../lib/types';
import { TaskCard } from './TaskCard';

interface TaskPanelProps {
  thread: Thread | null;
}

export function TaskPanel({ thread }: TaskPanelProps): JSX.Element {
  const { tasks, pullRequests } = useThreadTasks(thread);

  const matchedPrUrls = new Set(
    tasks
      .map((t) => t.pullRequest?.url)
      .filter((url): url is string => Boolean(url)),
  );
  const unmatchedPrs = pullRequests.filter((pr) => !matchedPrUrls.has(pr.url));

  return (
    <aside className="hidden h-full w-80 shrink-0 flex-col border-l border-zinc-800 bg-zinc-900/30 lg:flex">
      <div className="border-b border-zinc-800 px-4 py-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
          Tasks
        </div>
        <div className="mt-0.5 text-[11px] text-zinc-500">
          {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} ·{' '}
          {pullRequests.length} {pullRequests.length === 1 ? 'PR' : 'PRs'}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {tasks.length === 0 && unmatchedPrs.length === 0 ? (
          <div className="px-2 py-8 text-center text-xs text-zinc-500">
            No tasks have been spawned for this thread yet.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {tasks.map(({ task, pullRequest }) => (
              <TaskCard key={task.id} task={task} pullRequest={pullRequest} />
            ))}

            {unmatchedPrs.length > 0 ? (
              <div className="mt-3">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                  Other pull requests
                </div>
                <div className="flex flex-col gap-2">
                  {unmatchedPrs.map((pr) => (
                    <button
                      key={pr.url}
                      type="button"
                      onClick={() => void window.electronAPI.openExternal(pr.url)}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 text-left transition hover:border-emerald-500/40"
                    >
                      <div className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                        {pr.repoFullName}
                      </div>
                      <div className="mt-1 text-sm font-medium text-zinc-100">
                        #{pr.number} · {pr.state}
                        {pr.draft ? ' · draft' : ''}
                      </div>
                      <div className="mt-1 truncate text-[11px] text-zinc-500">
                        {pr.headRef} → {pr.baseRef}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </aside>
  );
}
