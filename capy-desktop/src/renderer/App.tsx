import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { LoginScreen } from './components/LoginScreen';
import { AppShell } from './components/AppShell';
import { Toasts } from './components/Toast';

export default function App(): JSX.Element {
  const token = useAppStore((s) => s.token);
  const bootstrapped = useAppStore((s) => s.bootstrapped);
  const setToken = useAppStore((s) => s.setToken);
  const setBootstrapped = useAppStore((s) => s.setBootstrapped);
  const pushToast = useAppStore((s) => s.pushToast);

  // Hydrate persisted token from main process on first paint.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [stored, hasEncryption] = await Promise.all([
          window.electronAPI.loadToken(),
          window.electronAPI.isEncryptionAvailable(),
        ]);
        if (cancelled) return;
        if (stored) setToken(stored);
        if (!hasEncryption) {
          pushToast({
            kind: 'info',
            text:
              'OS encryption unavailable on this device — token is stored in plain text.',
          });
        }
      } catch (err) {
        if (cancelled) return;
        // If the IPC bridge rejects we surface the failure rather than wedging
        // the app on the loading splash. The login screen will still render in
        // `finally` below so the user has a recovery path.
        pushToast({
          kind: 'error',
          text: `Failed to load stored token: ${
            (err as Error)?.message || 'unknown error'
          }`,
        });
      } finally {
        if (!cancelled) setBootstrapped(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setToken, setBootstrapped, pushToast]);

  // Main process can broadcast logout (e.g. from the app menu).
  useEffect(() => {
    return window.electronAPI.onAuthCleared(() => {
      setToken(null);
    });
  }, [setToken]);

  return (
    <div className="h-full w-full">
      {!bootstrapped ? (
        <div className="flex h-full items-center justify-center text-sm text-zinc-500">
          Loading…
        </div>
      ) : token ? (
        <AppShell />
      ) : (
        <LoginScreen />
      )}
      <Toasts />
    </div>
  );
}
