import type {
  ApiError,
  ApiErrorBody,
  ApiResult,
  CreateThreadInput,
  CreatedThread,
  Message,
  Model,
  Paginated,
  Project,
  Task,
  Thread,
} from './types';

const API_BASE = 'https://capy.ai/api';

export interface CapyApiClientOptions {
  /**
   * Invoked at most once per client instance the first time any request comes
   * back with `401 Unauthorized`. The store wires this to clear the persisted
   * token and reset auth state so the app falls back to the login screen.
   */
  onUnauthorized?: () => void;
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(API_BASE + path);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function parseError(response: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    /* ignore — fall back to status-only error */
  }
  const parsed = body as Partial<ApiErrorBody> | null;
  const code = parsed?.error?.code ?? `http_${response.status}`;
  const message =
    parsed?.error?.message ?? response.statusText ?? 'Request failed';
  return { code, message, status: response.status };
}

export class CapyApiClient {
  private unauthorizedFired = false;

  constructor(
    private readonly token: string,
    private readonly clientOptions: CapyApiClientOptions = {},
  ) {}

  private async request<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<ApiResult<T>> {
    const url = buildUrl(path, options.query);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
      Accept: 'application/json',
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: options.signal,
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        return {
          ok: false,
          error: { code: 'aborted', message: 'Request aborted', status: 0 },
        };
      }
      return {
        ok: false,
        error: {
          code: 'network_error',
          message: (err as Error).message || 'Network error',
          status: 0,
        },
      };
    }

    if (!response.ok) {
      const error = await parseError(response);
      if (error.status === 401 && !this.unauthorizedFired) {
        this.unauthorizedFired = true;
        try {
          this.clientOptions.onUnauthorized?.();
        } catch {
          /* never let the auth-cleanup hook break the request flow */
        }
      }
      return { ok: false, error };
    }

    // 204 No Content has no body.
    if (response.status === 204) {
      return { ok: true, data: undefined as T };
    }

    try {
      const data = (await response.json()) as T;
      return { ok: true, data };
    } catch (err) {
      return {
        ok: false,
        error: {
          code: 'invalid_response',
          message: (err as Error).message || 'Invalid JSON response',
          status: response.status,
        },
      };
    }
  }

  listProjects(opts: { cursor?: string; limit?: number } = {}): Promise<
    ApiResult<Paginated<Project>>
  > {
    return this.request<Paginated<Project>>('/v1/projects', {
      query: { cursor: opts.cursor, limit: opts.limit },
    });
  }

  getProject(projectId: string): Promise<ApiResult<Project>> {
    return this.request<Project>(`/v1/projects/${encodeURIComponent(projectId)}`);
  }

  listThreads(opts: {
    projectId: string;
    cursor?: string;
    limit?: number;
    status?: 'active' | 'idle' | 'archived';
  }): Promise<ApiResult<Paginated<Thread>>> {
    return this.request<Paginated<Thread>>('/v1/threads', {
      query: {
        projectId: opts.projectId,
        cursor: opts.cursor,
        limit: opts.limit ?? 20,
        status: opts.status,
      },
    });
  }

  getThread(threadId: string): Promise<ApiResult<Thread>> {
    return this.request<Thread>(`/v1/threads/${encodeURIComponent(threadId)}`);
  }

  createThread(input: CreateThreadInput): Promise<ApiResult<CreatedThread>> {
    const body: Record<string, unknown> = {
      projectId: input.projectId,
      prompt: input.prompt,
    };
    if (input.model) body['model'] = input.model;
    if (input.repos && input.repos.length > 0) body['repos'] = input.repos;
    return this.request<CreatedThread>('/v1/threads', {
      method: 'POST',
      body,
    });
  }

  sendMessage(
    threadId: string,
    message: string,
  ): Promise<ApiResult<{ id: string; status: 'sent' }>> {
    return this.request(
      `/v1/threads/${encodeURIComponent(threadId)}/message`,
      {
        method: 'POST',
        body: { message },
      },
    );
  }

  listMessages(
    threadId: string,
    opts: { cursor?: string; limit?: number } = {},
  ): Promise<ApiResult<Paginated<Message>>> {
    return this.request<Paginated<Message>>(
      `/v1/threads/${encodeURIComponent(threadId)}/messages`,
      {
        query: {
          cursor: opts.cursor,
          limit: opts.limit ?? 100,
        },
      },
    );
  }

  stopThread(
    threadId: string,
  ): Promise<ApiResult<{ id: string; status: string }>> {
    return this.request(`/v1/threads/${encodeURIComponent(threadId)}/stop`, {
      method: 'POST',
    });
  }

  getTask(taskId: string): Promise<ApiResult<Task>> {
    return this.request<Task>(`/v1/tasks/${encodeURIComponent(taskId)}`);
  }

  listModels(): Promise<ApiResult<{ models: Model[] }>> {
    return this.request<{ models: Model[] }>('/v1/models');
  }
}
