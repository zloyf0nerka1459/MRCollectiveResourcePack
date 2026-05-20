import { useEffect, useState, type FormEvent } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { CreatedThread, Model } from '../lib/types';

interface NewThreadModalProps {
  projectId: string;
  onClose: () => void;
  onCreated: (thread: CreatedThread) => void;
}

export function NewThreadModal({
  projectId,
  onClose,
  onCreated,
}: NewThreadModalProps): JSX.Element {
  const client = useAppStore((s) => s.client);
  const pushToast = useAppStore((s) => s.pushToast);

  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState<string>('');
  const [repoFullName, setRepoFullName] = useState('');
  const [branch, setBranch] = useState('');
  const [models, setModels] = useState<Model[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!client) return;
    let cancelled = false;
    void client.listModels().then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        if (result.error.status !== 401) {
          pushToast({ kind: 'error', text: result.error.message });
        }
        return;
      }
      setModels(result.data.models);
      const defaultModel =
        result.data.models.find((m) => m.captainEligible) ??
        result.data.models[0];
      if (defaultModel) setModel(defaultModel.id);
    });
    return () => {
      cancelled = true;
    };
  }, [client, pushToast]);

  const onSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!client) return;
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      pushToast({ kind: 'error', text: 'Prompt cannot be empty.' });
      return;
    }
    setSubmitting(true);
    const repos =
      repoFullName.trim() && branch.trim()
        ? [{ repoFullName: repoFullName.trim(), branch: branch.trim() }]
        : undefined;
    const result = await client.createThread({
      projectId,
      prompt: trimmedPrompt,
      ...(model ? { model } : {}),
      ...(repos ? { repos } : {}),
    });
    setSubmitting(false);
    if (!result.ok) {
      if (result.error.status !== 401) {
        pushToast({ kind: 'error', text: result.error.message });
      }
      return;
    }
    pushToast({ kind: 'success', text: 'Thread started.' });
    onCreated(result.data);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-xl rounded-xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              New thread
            </div>
            <h2 className="mt-1 text-lg font-semibold text-zinc-100">
              Start a Capy session
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-500 transition hover:text-zinc-200"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
          Prompt
        </label>
        <textarea
          autoFocus
          rows={6}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe what you want Capy to do…"
          className="w-full resize-y rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm leading-6 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
        />

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
              Model
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none transition focus:border-emerald-500"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.provider}
                  {m.captainEligible ? '' : ' (build only)'}
                </option>
              ))}
              {models.length === 0 ? (
                <option value="">Loading models…</option>
              ) : null}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
              Repo (optional)
            </label>
            <input
              type="text"
              spellCheck={false}
              value={repoFullName}
              onChange={(e) => setRepoFullName(e.target.value)}
              placeholder="owner/repo"
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs outline-none transition focus:border-emerald-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
              Branch (optional, required with repo)
            </label>
            <input
              type="text"
              spellCheck={false}
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
              className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs outline-none transition focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !prompt.trim()}
            className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400"
          >
            {submitting ? 'Starting…' : 'Start thread'}
          </button>
        </div>
      </form>
    </div>
  );
}
