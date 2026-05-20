import { useEffect, useState } from 'react';
import { useProjects } from '../hooks/useProjects';
import { useThreads } from '../hooks/useThreads';
import { useMessages } from '../hooks/useMessages';
import { useAppStore } from '../store/useAppStore';
import { Sidebar } from './Sidebar';
import { ThreadView } from './ThreadView';
import { TaskPanel } from './TaskPanel';
import { NewThreadModal } from './NewThreadModal';
import { EmptyState } from './EmptyState';

export function AppShell(): JSX.Element {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const activeThreadId = useAppStore((s) => s.activeThreadId);
  const setActiveProject = useAppStore((s) => s.setActiveProject);
  const setActiveThread = useAppStore((s) => s.setActiveThread);
  const setToken = useAppStore((s) => s.setToken);
  const taskPanelOpen = useAppStore((s) => s.taskPanelOpen);

  const { projects, loading: projectsLoading } = useProjects();
  const {
    threads,
    loading: threadsLoading,
    hasMore: hasMoreThreads,
    loadMore: loadMoreThreads,
    reload: reloadThreads,
  } = useThreads(activeProjectId);
  const { thread, messages, loading, sending, send, stop } =
    useMessages(activeThreadId);

  const [newThreadOpen, setNewThreadOpen] = useState(false);

  // Fall back to the first project once projects load if none was persisted
  // or the persisted one is no longer accessible.
  useEffect(() => {
    if (projects.length === 0) return;
    if (!activeProjectId || !projects.some((p) => p.id === activeProjectId)) {
      const first = projects[0];
      if (first) setActiveProject(first.id);
    }
  }, [projects, activeProjectId, setActiveProject]);

  // Auto-select the most recently active thread when switching projects.
  useEffect(() => {
    if (!activeProjectId) {
      setActiveThread(null);
      return;
    }
    if (threads.length === 0) {
      setActiveThread(null);
      return;
    }
    if (activeThreadId && threads.some((t) => t.id === activeThreadId)) return;
    const first = threads[0];
    if (first) setActiveThread(first.id);
  }, [activeProjectId, threads, activeThreadId, setActiveThread]);

  const logout = async (): Promise<void> => {
    await window.electronAPI.clearToken();
    setToken(null);
  };

  return (
    <div className="flex h-full w-full bg-zinc-950">
      <Sidebar
        projects={projects}
        projectsLoading={projectsLoading}
        threads={threads}
        threadsLoading={threadsLoading}
        hasMoreThreads={hasMoreThreads}
        onLoadMoreThreads={loadMoreThreads}
        onNewThread={() => setNewThreadOpen(true)}
        onLogout={() => void logout()}
      />

      <main className="flex h-full min-w-0 flex-1">
        {activeThreadId ? (
          <ThreadView
            thread={thread}
            messages={messages}
            loading={loading}
            sending={sending}
            onSend={send}
            onStop={stop}
          />
        ) : (
          <div className="flex h-full flex-1 items-center justify-center">
            <EmptyState
              title={activeProjectId ? 'No thread selected' : 'No project'}
              body={
                activeProjectId
                  ? 'Pick a thread on the left or start a new one.'
                  : 'Choose a project to view its threads.'
              }
              {...(activeProjectId
                ? {
                    action: {
                      label: 'New thread',
                      onClick: () => setNewThreadOpen(true),
                    },
                  }
                : {})}
            />
          </div>
        )}
        {taskPanelOpen && activeThreadId ? (
          <TaskPanel thread={thread} />
        ) : null}
      </main>

      {newThreadOpen && activeProjectId ? (
        <NewThreadModal
          projectId={activeProjectId}
          onClose={() => setNewThreadOpen(false)}
          onCreated={(created) => {
            setNewThreadOpen(false);
            setActiveThread(created.id);
            void reloadThreads();
          }}
        />
      ) : null}
    </div>
  );
}
