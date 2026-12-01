import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Flame,
  HelpCircle,
  MessageSquare,
  Send,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import { RealtimeChatPanel } from '@/components/room/RealtimeChatPanel';
import type { RoomMessage, RoomPlayerView } from '@/types/database';
import type { ClueItem } from '@/types/game';

interface CluesAndCommsPanelProps {
  clues: ClueItem[];
  currentChapter: number;
  whisperTokens: number;
  messages: RoomMessage[];
  players: RoomPlayerView[];
  currentUserId: string;
  onShareClue: (clueId: string) => Promise<void>;
  onSendMessage: (content: string) => Promise<void>;
  onSendReaction: (reaction: string) => Promise<void>;
  onAddNote: (note: string) => Promise<void>;
}

const QUICK_REACTIONS = [
  { id: 'agree', label: 'Agree', icon: ThumbsUp },
  { id: 'uncertain', label: 'Uncertain', icon: HelpCircle },
  { id: 'breakthrough', label: 'Breakthrough', icon: Flame },
  { id: 'caution', label: 'False Clue?', icon: AlertTriangle },
];

export function CluesAndCommsPanel({
  clues,
  currentChapter,
  whisperTokens,
  messages,
  players,
  currentUserId,
  onShareClue,
  onSendMessage,
  onSendReaction,
  onAddNote,
}: CluesAndCommsPanelProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'notebook'>('chat');
  const [noteDraft, setNoteDraft] = useState('');
  const [sharingId, setSharingId] = useState<string | null>(null);

  const visibleClues = clues.filter((c) => c.chapter <= currentChapter);
  const notes = messages.filter((m) => m.type === 'notebook');
  const chatMessages = messages.filter((m) => m.type !== 'notebook');

  async function handleNoteSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = noteDraft.trim();
    if (!clean) return;
    setNoteDraft('');
    await onAddNote(clean);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Private Clues */}
      <section className="rounded-2xl border border-[#2f2633] bg-[#1b161e]/90 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#fbf6ec]">
            My Clues (Private)
          </h2>
          <span className="rounded-full border border-[#c8283f]/45 bg-[#c8283f]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#ffb0bc]">
            {whisperTokens} Whisper {whisperTokens === 1 ? 'Token' : 'Tokens'}
          </span>
        </div>

        <div className="mt-3 max-h-60 space-y-2.5 overflow-y-auto pr-1">
          {visibleClues.map((clue) => (
            <article
              key={clue.id}
              className="rounded-xl border border-[#2f2633] bg-[#120f14]/85 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#f4ebd9]">
                  Ch. {clue.chapter} · {clue.title}
                </span>
                <button
                  type="button"
                  disabled={whisperTokens <= 0 || sharingId === clue.id}
                  onClick={async () => {
                    setSharingId(clue.id);
                    await onShareClue(clue.id);
                    setSharingId(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#c8283f]/45 bg-[#c8283f]/15 px-2 py-1 text-[11px] font-medium text-[#ffb0bc] transition-colors hover:bg-[#c8283f] hover:text-[#fbf6ec] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Share exact clue
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#dfd0b4]/80">{clue.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Quick Reactions */}
      <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick reactions">
        {QUICK_REACTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSendReaction(item.label)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#2f2633] bg-[#1b161e]/85 px-2 py-2 text-[11px] font-medium text-[#dfd0b4]/85 transition-colors hover:border-[#e03a52]/50 hover:text-[#fbf6ec]"
            >
              <Icon className="h-3.5 w-3.5 text-[#e03a52]" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Shared Chat / Clue Notebook Tabs */}
      <div className="flex flex-1 flex-col">
        <div className="mb-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            aria-pressed={activeTab === 'chat'}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              activeTab === 'chat'
                ? 'border-[#e03a52] bg-[#c8283f]/20 text-[#fbf6ec]'
                : 'border-[#2f2633] bg-[#1b161e] text-[#dfd0b4]/70'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Dispatch
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notebook')}
            aria-pressed={activeTab === 'notebook'}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              activeTab === 'notebook'
                ? 'border-[#e03a52] bg-[#c8283f]/20 text-[#fbf6ec]'
                : 'border-[#2f2633] bg-[#1b161e] text-[#dfd0b4]/70'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Clue Notebook ({notes.length})
          </button>
        </div>

        {activeTab === 'chat' ? (
          <div className="flex-1">
            <RealtimeChatPanel
              messages={chatMessages}
              players={players}
              currentUserId={currentUserId}
              onSendMessage={onSendMessage}
            />
          </div>
        ) : (
          <section className="flex min-h-[320px] flex-1 flex-col rounded-2xl border border-[#2f2633] bg-[#1b161e]/90">
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {notes.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#dfd0b4]/55">
                  Pin shared deductions here so neither explorer loses track.
                </p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[#2f2633] bg-[#120f14] px-3.5 py-2.5 text-xs text-[#f4ebd9]"
                  >
                    {n.content}
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleNoteSubmit} className="border-t border-[#2f2633] p-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Pin a shared deduction..."
                  className="min-h-[42px] flex-1 rounded-xl border border-[#2f2633] bg-[#120f14] px-3 py-2 text-xs text-[#fbf6ec] placeholder-[#dfd0b4]/35 focus:border-[#c8283f] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!noteDraft.trim()}
                  aria-label="Pin note"
                  className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-[#c8283f] text-[#fbf6ec] hover:bg-[#e03a52] disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
