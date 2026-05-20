import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export function Toasts(): JSX.Element {
  const toasts = useAppStore((s) => s.toasts);
  const dismiss = useAppStore((s) => s.dismissToast);

  // No-op effect; toasts auto-dismiss in the store.
  useEffect(() => undefined, []);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={
            'pointer-events-auto max-w-sm rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur ' +
            toneClass(toast.kind)
          }
        >
          <div className="flex items-start gap-3">
            <span className="flex-1">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="text-zinc-400 transition hover:text-zinc-100"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function toneClass(kind: 'error' | 'info' | 'success'): string {
  switch (kind) {
    case 'error':
      return 'border-red-500/40 bg-red-950/80 text-red-100';
    case 'success':
      return 'border-emerald-500/40 bg-emerald-950/80 text-emerald-100';
    case 'info':
    default:
      return 'border-zinc-700 bg-zinc-900/90 text-zinc-100';
  }
}
