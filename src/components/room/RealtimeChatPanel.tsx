import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import type { RoomMessage, RoomPlayerView } from '@/types/database';

interface RealtimeChatPanelProps {
  messages: RoomMessage[];
  players: RoomPlayerView[];
  currentUserId: string;
  onSendMessage: (content: string) => Promise<void>;
  title?: string;
  placeholder?: string;
}

export function RealtimeChatPanel({
  messages,
  players,
  currentUserId,
  onSendMessage,
  title = 'Expedition Dispatch',
  placeholder = 'Share observations in your own words...',
}: RealtimeChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputId = useId();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const playerById = new Map(players.map((p) => [p.user_id, p]));

  async function submitDraft() {
    const clean = draft.trim();
    if (!clean || sending) return;
    setSending(true);
    setDraft('');
    await onSendMessage(clean);
    setSending(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await submitDraft();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitDraft();
    }
  }

  return (
    <section
      aria-label={title}
      className="flex h-full min-h-[320px] flex-col rounded-2xl border border-[#2f2633] bg-[#1b161e]/90"
    >
      <header className="flex items-center justify-between border-b border-[#2f2633] px-4 py-3">
        <h2 className="font-display text-base font-semibold text-[#fbf6ec]">{title}</h2>
        <span className="text-xs text-[#dfd0b4]/55">Realtime</span>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#dfd0b4]/55">
            No dispatches yet. Say hello to your partner.
          </p>
        ) : (
          messages.map((msg) => {
            const sender = playerById.get(msg.user_id);
            const isMine = msg.user_id === currentUserId;

            if (msg.type === 'system') {
              return (
                <div
                  key={msg.id}
                  className="rounded-lg border border-[#2f2633] bg-[#120f14]/70 px-3 py-2 text-center text-xs text-[#dfd0b4]/75"
                >
                  {msg.content}
                </div>
              );
            }

            if (msg.type === 'clue') {
              return (
                <div
                  key={msg.id}
                  className="rounded-xl border border-[#e03a52]/45 bg-[#c8283f]/15 px-3.5 py-2.5 text-xs text-[#ffe3e7]"
                >
                  <p className="font-semibold uppercase tracking-wider text-[#ff9aa8]">
                    Whispered Clue · {sender?.username || 'Partner'}
                  </p>
                  <p className="mt-1 leading-relaxed">{msg.content}</p>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-1 text-[11px] text-[#dfd0b4]/60">
                  {sender?.username || 'Explorer'} ({sender?.role || '?'})
                </span>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    isMine
                      ? 'bg-[#c8283f] text-[#fbf6ec]'
                      : 'border border-[#2f2633] bg-[#120f14] text-[#f4ebd9]'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-[#2f2633] p-3">
        <div className="flex items-center gap-2">
          <label htmlFor={inputId} className="visually-hidden">
            Message partner
          </label>
          <input
            id={inputId}
            type="text"
            maxLength={500}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="min-h-[44px] flex-1 rounded-xl border border-[#2f2633] bg-[#120f14] px-3.5 py-2 text-sm text-[#fbf6ec] placeholder-[#dfd0b4]/35 focus:border-[#c8283f] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#c8283f] px-3.5 text-[#fbf6ec] transition-colors hover:bg-[#e03a52] disabled:opacity-45"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  );
}
