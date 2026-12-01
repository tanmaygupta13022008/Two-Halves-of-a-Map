import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Hourglass, RotateCcw } from 'lucide-react';
import { useAuth } from '@/contexts/authContextValue';
import { formatRpcError } from '@/lib/errors';
import { soundEngine } from '@/lib/audio';
import { supabase } from '@/lib/supabase';
import { RedThreadLoader } from '@/components/common/RedThreadLoader';
import { GameHud } from '@/components/game/GameHud';
import { SplitMapBoard } from '@/components/game/SplitMapBoard';
import { CluesAndCommsPanel } from '@/components/game/CluesAndCommsPanel';
import { DecisionPointView } from '@/components/game/DecisionPointView';
import { SuccessRevealView } from '@/components/game/SuccessRevealView';
import type { JoinRoomResult, RoomMessage } from '@/types/database';
import type { GameViewPayload } from '@/types/game';

export function GamePage() {
  const { code = '' } = useParams();
  const cleanCode = code.trim().toUpperCase();
  const { user } = useAuth();

  const [view, setView] = useState<GameViewPayload | null>(null);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [glitchActive, setGlitchActive] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(soundEngine.isEnabled());
  const [spectatorCopied, setSpectatorCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadView = useCallback(async (roomId: string) => {
    const [viewRes, msgRes] = await Promise.all([
      supabase.rpc('get_my_view', { p_room_id: roomId }),
      supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true }),
    ]);

    if (viewRes.error) {
      setError(formatRpcError(viewRes.error.message));
    } else {
      setView(viewRes.data as GameViewPayload);
    }

    if (msgRes.data) {
      setMessages(msgRes.data as RoomMessage[]);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function init() {
      setLoading(true);
      const joinRes = await supabase.rpc('join_room', { p_code: cleanCode });
      if (!active) return;

      if (joinRes.error) {
        setError(formatRpcError(joinRes.error.message));
        setLoading(false);
        return;
      }

      const joined = joinRes.data as JoinRoomResult;
      await loadView(joined.room_id);
      if (active) setLoading(false);
    }

    void init();
    return () => {
      active = false;
    };
  }, [cleanCode, loadView, user]);

  // Realtime subscriptions for rooms, room_players, and messages
  useEffect(() => {
    if (!view?.room.id) return;
    const roomId = view.room.id;

    const channel = supabase
      .channel(`game-room-${roomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const incoming = payload.new as RoomMessage;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        () => {
          void loadView(roomId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'room_players', filter: `room_id=eq.${roomId}` },
        () => {
          void loadView(roomId);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadView, view?.room.id]);

  // Live 1-second timer tick & timeout enforcement
  useEffect(() => {
    if (view?.room.status !== 'playing' || view.room.mode !== 'timed') return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [view?.room.mode, view?.room.status]);

  const remainingSeconds = useMemo(() => {
    if (!view || view.room.mode !== 'timed' || !view.room.started_at) return null;
    const started = new Date(view.room.started_at).getTime();
    const elapsed = Math.floor((nowMs - started) / 1000) + view.room.time_penalty_seconds;
    return Math.max(0, view.room.time_limit_seconds - elapsed);
  }, [nowMs, view]);

  useEffect(() => {
    if (remainingSeconds === 0 && view?.room.status === 'playing') {
      void supabase.rpc('check_timeout', { p_room_id: view.room.id }).then(() => {
        void loadView(view.room.id);
      });
    }
  }, [loadView, remainingSeconds, view?.room.id, view?.room.status]);

  const fadeProgress = useMemo(() => {
    if (!view || view.room.mode !== 'timed' || remainingSeconds === null) return 0;
    const ratio = 1 - remainingSeconds / Math.max(1, view.room.time_limit_seconds);
    return Math.max(0, Math.min(1, ratio));
  }, [remainingSeconds, view]);

  function showTransientBanner(msg: string) {
    setBanner(msg);
    setTimeout(() => setBanner(null), 4000);
  }

  async function handleShareClue(clueId: string) {
    if (!view) return;
    const { error: rpcErr } = await supabase.rpc('share_clue', {
      p_room_id: view.room.id,
      p_clue_id: clueId,
    });
    if (rpcErr) {
      showTransientBanner(formatRpcError(rpcErr.message));
      return;
    }
    soundEngine.playPaperRustle();
    await loadView(view.room.id);
  }

  async function handleUpdateCh1Draft(draft: Record<string, string>) {
    if (!view) return;
    const { error: rpcErr } = await supabase.rpc('update_ch1_draft', {
      p_room_id: view.room.id,
      p_draft: draft,
    });
    if (rpcErr) showTransientBanner(formatRpcError(rpcErr.message));
  }

  async function handleToggleCh1Agree(agree: boolean) {
    if (!view) return;
    const { data, error: rpcErr } = await supabase.rpc('toggle_ch1_agree', {
      p_room_id: view.room.id,
      p_agree: agree,
    });
    if (rpcErr) {
      showTransientBanner(formatRpcError(rpcErr.message));
      return;
    }
    const res = data as { correct?: boolean; waiting_for_partner?: boolean };
    if (res.correct === false) {
      soundEngine.playGlitch();
      showTransientBanner('Landmark alignment did not match. Check the false clue together.');
    }
    await loadView(view.room.id);
  }

  async function handleSubmitCh2(destinationId: string) {
    if (!view) return;
    const { data, error: rpcErr } = await supabase.rpc('submit_answer', {
      p_room_id: view.room.id,
      p_chapter: 2,
      p_answer: { destinationId },
    });
    if (rpcErr) {
      showTransientBanner(formatRpcError(rpcErr.message));
      return;
    }
    const res = data as { correct: boolean; glitch?: boolean };
    if (!res.correct) {
      soundEngine.playGlitch();
      setGlitchActive(true);
      setTimeout(() => setGlitchActive(false), 1100);
      showTransientBanner('Map glitch! That route missed the landmark.');
    }
    await loadView(view.room.id);
  }

  async function handleSubmitPin(x: number, y: number) {
    if (!view) return;
    const { data, error: rpcErr } = await supabase.rpc('submit_pin', {
      p_room_id: view.room.id,
      p_x: x,
      p_y: y,
    });
    if (rpcErr) {
      showTransientBanner(formatRpcError(rpcErr.message));
      return;
    }
    const res = data as { merged: boolean; waiting_for_partner?: boolean };
    if (!res.merged && !res.waiting_for_partner) {
      showTransientBanner('Your pins have not converged yet. Refine the coordinates together.');
    }
    await loadView(view.room.id);
  }

  async function handleRequestHint() {
    if (!view) return;
    const { error: rpcErr } = await supabase.rpc('request_hint', { p_room_id: view.room.id });
    if (rpcErr) {
      showTransientBanner(formatRpcError(rpcErr.message));
      return;
    }
    await loadView(view.room.id);
  }

  async function handleSendMessage(content: string) {
    if (!view || !user) return;
    await supabase.from('messages').insert({
      room_id: view.room.id,
      user_id: user.id,
      type: 'chat',
      content,
    });
  }

  async function handleSendReaction(reaction: string) {
    if (!view || !user) return;
    await supabase.from('messages').insert({
      room_id: view.room.id,
      user_id: user.id,
      type: 'reaction',
      content: `Signaled: ${reaction}`,
    });
  }

  async function handleAddNote(note: string) {
    if (!view || !user) return;
    await supabase.from('messages').insert({
      room_id: view.room.id,
      user_id: user.id,
      type: 'notebook',
      content: note,
    });
  }

  async function handleSubmitDecision(choice: string) {
    if (!view) return;
    const { error: rpcErr } = await supabase.rpc('submit_decision', {
      p_room_id: view.room.id,
      p_choice: choice,
    });
    if (rpcErr) {
      showTransientBanner(formatRpcError(rpcErr.message));
      return;
    }
    await loadView(view.room.id);
  }

  async function handleSubmitReflection(text: string) {
    if (!view) return;
    const { error: rpcErr } = await supabase.rpc('submit_reflection', {
      p_room_id: view.room.id,
      p_text: text,
    });
    if (rpcErr) {
      showTransientBanner(formatRpcError(rpcErr.message));
      return;
    }
    await loadView(view.room.id);
  }

  function handleCopySpectator() {
    if (!view) return;
    const url = `${window.location.origin}/spectate/${view.room.spectator_token}`;
    void navigator.clipboard.writeText(url).then(() => {
      setSpectatorCopied(true);
      setTimeout(() => setSpectatorCopied(false), 2000);
    });
  }

  if (loading) {
    return <RedThreadLoader label={`Unsealing map ${cleanCode}...`} />;
  }

  if (error || !view) {
    return (
      <div className="candlelight-glow flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md rounded-2xl border border-[#2f2633] bg-[#1b161e] p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#fbf6ec]">
            Expedition Unavailable
          </h1>
          <p className="mt-2 text-sm text-[#dfd0b4]/75">{error || 'Room not found.'}</p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#c8283f] px-5 py-2.5 text-sm font-semibold text-[#fbf6ec]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="candlelight-glow min-h-screen text-[#fbf6ec]">
      <GameHud
        view={view}
        remainingSeconds={remainingSeconds}
        fadeProgress={fadeProgress}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled(soundEngine.toggle())}
        onRequestHint={handleRequestHint}
        onCopySpectator={handleCopySpectator}
        spectatorCopied={spectatorCopied}
      />

      {banner && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div
            role="status"
            className="rounded-xl border border-[#e03a52]/50 bg-[#c8283f]/20 px-4 py-2.5 text-center text-xs font-medium text-[#ffe3e7]"
          >
            {banner}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {view.room.status === 'failed' && (
          <section className="mx-auto max-w-lg rounded-2xl border border-[#2f2633] bg-[#1b161e]/95 p-8 text-center shadow-2xl">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c8283f]/40 bg-[#c8283f]/15 text-[#e03a52]">
              <Hourglass className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-3xl font-semibold text-[#fbf6ec]">
              The Ink Has Faded
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#dfd0b4]/80">
              Time ran out before both halves could meet. Even great explorers lose the trail in
              the dark — open a fresh expedition and try again together.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#c8283f] px-6 py-2.5 text-sm font-semibold text-[#fbf6ec] hover:bg-[#e03a52]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Link>
          </section>
        )}

        {view.room.status === 'decision' && view.decision_prompt && (
          <DecisionPointView
            prompt={view.decision_prompt}
            myDecision={view.my_decision}
            onSubmitDecision={handleSubmitDecision}
          />
        )}

        {view.room.status === 'solved' && (
          <SuccessRevealView view={view} onSubmitReflection={handleSubmitReflection} />
        )}

        {view.room.status === 'playing' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <SplitMapBoard
                view={view}
                fadeProgress={fadeProgress}
                glitchActive={glitchActive}
                onUpdateCh1Draft={handleUpdateCh1Draft}
                onToggleCh1Agree={handleToggleCh1Agree}
                onSubmitCh2={handleSubmitCh2}
                onSubmitPin={handleSubmitPin}
              />
            </div>

            <div className="lg:col-span-4">
              <CluesAndCommsPanel
                clues={view.my_data.clues || []}
                currentChapter={view.room.current_chapter}
                whisperTokens={view.my_whisper_tokens}
                messages={messages}
                players={view.players}
                currentUserId={user?.id || ''}
                onShareClue={handleShareClue}
                onSendMessage={handleSendMessage}
                onSendReaction={handleSendReaction}
                onAddNote={handleAddNote}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
