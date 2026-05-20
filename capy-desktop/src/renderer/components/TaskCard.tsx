import type { TaskStatus, ThreadPullRequest, ThreadTaskSummary } from '../lib/types';

interface TaskCardProps {
  task: ThreadTaskSummary;
  pullRequest: ThreadPullRequest | null;
}

export function TaskCard({ task, pullRequest }: TaskCardProps): JSX.Element {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
            {task.identifier}
          </div>
          <div className="mt-1 text-sm font-medium text-zinc-100">
            {task.title || 'Untitled task'}
          </div>
        </div>
        <TaskStatusBadge status={task.status} />
      </div>
      {pullRequest ? (
        <button
          type="button"
          onClick={() => void window.electronAPI.openExternal(pullRequest.url)}
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-200 transition hover:bg-emerald-500/20"
        >
          PR #{pullRequest.number} · {pullRequest.state}
          {pullRequest.draft ? ' · draft' : ''}
        </button>
      ) : null}
    </div>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }): JSX.Element {
  const tone =
    status === 'completed'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
      : status === 'in_progress'
        ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
        : status === 'needs_review'
          ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
          : status === 'error'
            ? 'border-red-500/40 bg-red-500/10 text-red-300'
            : status === 'queued'
              ? 'border-zinc-600 bg-zinc-700/60 text-zinc-200'
              : status === 'archived'
                ? 'border-zinc-700 bg-zinc-800/60 text-zinc-500'
                : 'border-zinc-700 bg-zinc-800 text-zinc-300';
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${tone}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}
