// Types derived from https://docs.capy.ai/openapi.json (v1.0.0).
// Optional fields are typed loosely so future additions don't break the build.

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ApiError {
  code: string;
  message: string;
  /** HTTP status, when known. 0 indicates a network/transport failure. */
  status: number;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ProjectRepo {
  repoFullName: string;
  branch: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  taskCode: string;
  repos: ProjectRepo[];
  createdAt: string;
  updatedAt: string;
}

export type ThreadStatus = 'active' | 'idle' | 'archived';
export type ThreadRunState =
  | 'running'
  | 'queued'
  | 'waiting'
  | 'blocked'
  | 'ready'
  | 'archived';

export type TaskStatus =
  | 'backlog'
  | 'queued'
  | 'in_progress'
  | 'needs_review'
  | 'completed'
  | 'error'
  | 'archived';

export interface ThreadTaskSummary {
  id: string;
  threadIndex: number | null;
  identifier: string;
  title: string;
  status: TaskStatus;
}

export interface ThreadPullRequest {
  number: number;
  url: string;
  repoFullName: string;
  state: string;
  headRef: string;
  baseRef: string;
  draft: boolean;
}

export interface SlackThreadRef {
  teamId: string;
  channelId: string;
  threadTs: string;
  url: string;
}

export interface Thread {
  id: string;
  projectId: string;
  title: string | null;
  status: ThreadStatus;
  runState: ThreadRunState;
  waitingOn: string[];
  blockedOn: string[];
  pendingWakeups: number;
  tasks: ThreadTaskSummary[];
  pullRequests: ThreadPullRequest[];
  slackThreads: SlackThreadRef[];
  createdAt: string;
  updatedAt: string;
}

/** Subset of Thread returned by POST /v1/threads (no tasks/PRs yet). */
export interface CreatedThread {
  id: string;
  projectId: string;
  title: string | null;
  status: ThreadStatus;
  runState: ThreadRunState;
  waitingOn: string[];
  blockedOn: string[];
  pendingWakeups: number;
  createdAt: string;
}

export interface Message {
  id: string;
  source: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  threadIndex: number | null;
  identifier: string;
  title: string;
  prompt: string;
  status: TaskStatus;
  pullRequest: null;
  slackThreads: SlackThreadRef[];
  currentJamId: string | null;
  createdAt: string;
  updatedAt: string;
  threadId: string | null;
}

export interface Model {
  id: string;
  name: string;
  provider: string;
  captainEligible: boolean;
}

export interface CreateThreadInput {
  projectId: string;
  prompt: string;
  model?: string;
  repos?: ProjectRepo[];
}
