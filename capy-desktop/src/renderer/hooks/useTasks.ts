import { useMemo } from 'react';
import type { Thread, ThreadPullRequest, ThreadTaskSummary } from '../lib/types';

export interface ThreadTaskView {
  task: ThreadTaskSummary;
  pullRequest: ThreadPullRequest | null;
}

/**
 * Capy's v1 API doesn't expose a standalone `/v1/tasks` list endpoint — task
 * summaries are embedded on the parent thread and PRs are a sibling array.
 * We join them here so the panel can render a single list of cards.
 */
export function useThreadTasks(thread: Thread | null): {
  tasks: ThreadTaskView[];
  pullRequests: ThreadPullRequest[];
} {
  return useMemo(() => {
    if (!thread) return { tasks: [], pullRequests: [] };

    const prByThreadIndex = new Map<number, ThreadPullRequest>();
    for (const pr of thread.pullRequests) {
      // PR head refs follow the convention "capy/<taskCode>-<threadIndex>-<slug>".
      // We don't have a guaranteed task↔PR mapping in the schema, so we keep
      // PRs as a separate list and surface them at the top of the panel.
      const match = pr.headRef.match(/-(\d+)(?:-|$)/);
      if (match && match[1]) {
        const idx = Number(match[1]);
        if (!Number.isNaN(idx) && !prByThreadIndex.has(idx)) {
          prByThreadIndex.set(idx, pr);
        }
      }
    }

    const tasks: ThreadTaskView[] = thread.tasks.map((task) => ({
      task,
      pullRequest:
        task.threadIndex != null
          ? prByThreadIndex.get(task.threadIndex) ?? null
          : null,
    }));

    return { tasks, pullRequests: thread.pullRequests };
  }, [thread]);
}
