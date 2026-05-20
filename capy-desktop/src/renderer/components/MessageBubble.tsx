import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Message } from '../lib/types';
import { formatAbsoluteTime, formatRelativeTime } from '../lib/format';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps): JSX.Element {
  const isUser = message.source === 'user';
  const tone = isUser
    ? 'bg-emerald-500/10 border-emerald-500/30 text-zinc-50'
    : 'bg-zinc-900 border-zinc-800 text-zinc-100';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-lg border px-4 py-3 text-sm leading-relaxed ${tone}`}
      >
        <div className="markdown-body">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ href, children, ...rest }) => (
                <a
                  href={href ?? '#'}
                  onClick={(event) => {
                    event.preventDefault();
                    if (href && /^https:\/\//i.test(href)) {
                      void window.electronAPI.openExternal(href);
                    }
                  }}
                  {...rest}
                >
                  {children}
                </a>
              ),
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
        <div
          className="mt-2 text-[10px] uppercase tracking-wide text-zinc-500"
          title={formatAbsoluteTime(message.createdAt)}
        >
          {isUser ? 'You' : 'Capy'} · {formatRelativeTime(message.createdAt)}
        </div>
      </div>
    </div>
  );
}
