interface EmptyStateProps {
  title: string;
  body?: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ title, body, action }: EmptyStateProps): JSX.Element {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
      <div className="mb-3 text-2xl font-semibold text-zinc-200">{title}</div>
      {body ? <p className="max-w-md text-sm text-zinc-400">{body}</p> : null}
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-6 rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
