import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type FormEvent,
} from 'react';

interface ComposeBoxProps {
  onSend: (text: string) => Promise<boolean>;
  disabled?: boolean;
  sending?: boolean;
  placeholder?: string;
}

const MAX_HEIGHT = 200;

export function ComposeBox({
  onSend,
  disabled,
  sending,
  placeholder,
}: ComposeBoxProps): JSX.Element {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const submit = async (): Promise<void> => {
    const text = value.trim();
    if (!text || sending || disabled) return;
    const ok = await onSend(text);
    if (ok) setValue('');
  };

  const onSubmit = (event: FormEvent): void => {
    event.preventDefault();
    void submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="border-t border-zinc-800 bg-zinc-900/40 px-4 py-3"
    >
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder={placeholder ?? 'Message Capy…'}
          className="flex-1 resize-none rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm leading-6 placeholder-zinc-600 outline-none transition focus:border-emerald-500 disabled:opacity-50"
          style={{ maxHeight: MAX_HEIGHT }}
        />
        <button
          type="submit"
          disabled={disabled || sending || !value.trim()}
          className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400"
        >
          {sending ? 'Sending…' : 'Send'}
        </button>
      </div>
      <div className="mt-2 text-[11px] text-zinc-500">
        Enter to send · Shift+Enter for newline
      </div>
    </form>
  );
}
