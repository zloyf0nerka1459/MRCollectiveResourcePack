import { useState, type FormEvent } from 'react';
import { CapyApiClient } from '../lib/capyApi';
import { useAppStore } from '../store/useAppStore';

export function LoginScreen(): JSX.Element {
  const setToken = useAppStore((s) => s.setToken);
  const pushToast = useAppStore((s) => s.pushToast);
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Enter your Capy API token.');
      return;
    }
    if (!trimmed.startsWith('capy_')) {
      setError('Token should start with "capy_".');
      return;
    }

    setSubmitting(true);
    const client = new CapyApiClient(trimmed);
    const probe = await client.listProjects({ limit: 1 });
    if (!probe.ok) {
      setSubmitting(false);
      if (probe.error.status === 401) {
        setError('That token was rejected. Double-check and try again.');
      } else if (probe.error.status === 0) {
        setError(`Network error: ${probe.error.message}`);
      } else {
        setError(probe.error.message);
      }
      return;
    }

    const save = await window.electronAPI.saveToken(trimmed);
    setSubmitting(false);
    if (!save.ok) {
      setError('Failed to persist token to disk.');
      return;
    }
    if (save.fallback) {
      pushToast({
        kind: 'info',
        text: 'OS encryption unavailable — token saved as plain text.',
      });
    }
    setToken(trimmed);
  };

  const openTokens = (): void => {
    void window.electronAPI.openExternal('https://capy.ai/settings/tokens');
  };

  return (
    <div className="flex h-full items-center justify-center bg-zinc-950 px-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900/80 p-8 shadow-2xl"
      >
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Capy Desktop
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-100">
            Sign in with your API token
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Paste a personal token to start using Capy from your desktop. We
            store it encrypted via Electron&apos;s safeStorage.
          </p>
        </div>

        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
          API Token
        </label>
        <input
          type="password"
          autoFocus
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="capy_xxx"
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm placeholder-zinc-600 outline-none transition focus:border-emerald-500"
        />
        {error ? (
          <div className="mt-3 rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-emerald-700 disabled:text-zinc-200"
        >
          {submitting ? 'Validating…' : 'Save & continue'}
        </button>

        <button
          type="button"
          onClick={openTokens}
          className="mt-3 w-full text-xs text-zinc-500 underline-offset-2 hover:text-emerald-400 hover:underline"
        >
          Need a token? Open capy.ai/settings/tokens
        </button>
      </form>
    </div>
  );
}
