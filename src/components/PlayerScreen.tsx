'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Droplets,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  LampDesk,
  Library,
  Loader2,
  Lock,
  Palette,
  PencilRuler,
  Sparkles,
  Tablet,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  CATEGORIES_META,
  evaluateMarketplace,
  formatINR,
  getMoodLabel,
  getTeamStorageKey,
  ITEM_MAP,
  MARKETPLACE_ITEMS,
  normalizeRoomCode,
  normalizeSelectedItems,
  ROUND_BUDGETS,
} from '@/lib/game-logic';
import type {
  MarketplaceItemId,
  SessionRow,
  TeamRow,
} from '@/types/game';
import { FourWeekSimulation } from './FourWeekSimulation';
import { MeeraAvatar } from './MeeraAvatar';
import { SetupNotice } from './SetupNotice';

interface PlayerScreenProps {
  rawRoomCode: string;
}

const ITEM_ICONS: Record<MarketplaceItemId, typeof BookOpen> = {
  workbooks: BookOpen,
  curriculum: GraduationCap,
  library: Library,
  tablets: Tablet,
  field_trip: Compass,
  art_science: Palette,
  sports_games: Gamepad2,
  vol_training: HeartHandshake,
  mentoring: UserCheck,
  desks_fans: LampDesk,
  stationery: PencilRuler,
  snacks: Utensils,
  water_firstaid: Droplets,
};

export function PlayerScreen({ rawRoomCode }: PlayerScreenProps) {
  const roomCode = normalizeRoomCode(decodeURIComponent(rawRoomCode));

  const [session, setSession] = useState<SessionRow | null>(null);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [myTeamId, setMyTeamId] = useState<string | null>(null);

  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const [joinName, setJoinName] = useState('');
  const [isJoiningDirect, setIsJoiningDirect] = useState(false);
  const [joinDirectError, setJoinDirectError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<MarketplaceItemId[]>([]);
  const [speechText, setSpeechText] = useState<string>(
    "Hi! I'm Meera. Tap any classroom item below to spend our ₹6,000 budget and watch how my day changes!"
  );
  const [speechKey, setSpeechKey] = useState(0);
  const [briefDismissed, setBriefDismissed] = useState(false);

  const [isLocking, setIsLocking] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;

    async function loadRoomState() {
      try {
        const supabase = getSupabaseClient();
        const { data: sessionData, error: sessionErr } = await supabase
          .from('sessions')
          .select('*')
          .eq('room_code', roomCode)
          .maybeSingle();

        if (!active) return;
        if (sessionErr) throw sessionErr;
        if (!sessionData) {
          setError(`Room "${roomCode}" does not exist.`);
          setLoading(false);
          return;
        }

        const typedSession = sessionData as SessionRow;
        setSession(typedSession);

        const { data: teamsData, error: teamsErr } = await supabase
          .from('teams')
          .select('*')
          .eq('session_id', typedSession.id)
          .order('created_at', { ascending: true });

        if (!active) return;
        if (teamsErr) throw teamsErr;
        const loadedTeams = (teamsData ?? []) as TeamRow[];
        setTeams(loadedTeams);

        const storedTeamId = window.localStorage.getItem(
          getTeamStorageKey(typedSession.room_code)
        );
        if (storedTeamId && loadedTeams.some((t) => t.id === storedTeamId)) {
          setMyTeamId(storedTeamId);
          const foundTeam = loadedTeams.find((t) => t.id === storedTeamId);
          if (foundTeam) {
            setSelectedIds(normalizeSelectedItems(foundTeam.selected_items));
          }
        } else {
          setMyTeamId(null);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load classroom room.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRoomState();

    return () => {
      active = false;
    };
  }, [roomCode]);

  const myTeam = useMemo(
    () => teams.find((t) => t.id === myTeamId) ?? null,
    [teams, myTeamId]
  );

  const activeSelectedIds = useMemo(() => {
    if (myTeam?.is_locked) {
      return normalizeSelectedItems(myTeam.selected_items);
    }
    return selectedIds;
  }, [myTeam, selectedIds]);

  useEffect(() => {
    if (!isSupabaseConfigured || !session?.id) return;

    const supabase = getSupabaseClient();
    const sessionId = session.id;

    const channel = supabase
      .channel(`play-room-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' && payload.new) {
            const nextSession = payload.new as SessionRow;
            setSession(nextSession);
            setLockError(null);
            if (nextSession.phase === 'round2') {
              setSpeechText(
                'Crowdfunding unlocked ₹19,000! Your Round 1 items are still here, so add everything we had to leave out!'
              );
              setSpeechKey((k) => k + 1);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'teams',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            const inserted = payload.new as TeamRow;
            setTeams((prev) =>
              prev.some((t) => t.id === inserted.id) ? prev : [...prev, inserted]
            );
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            const updated = payload.new as TeamRow;
            setTeams((prev) =>
              prev.map((t) => (t.id === updated.id ? updated : t))
            );
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const deletedId = (payload.old as { id: string }).id;
            setTeams((prev) => prev.filter((t) => t.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [session?.id]);

  async function handleDirectJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;

    const trimmed = joinName.trim();
    if (trimmed.length < 2) {
      setJoinDirectError('Enter a team name (at least 2 characters).');
      return;
    }

    setJoinDirectError(null);
    setIsJoiningDirect(true);

    try {
      const supabase = getSupabaseClient();
      const { data: team, error: teamErr } = await supabase
        .from('teams')
        .insert({
          session_id: session.id,
          team_name: trimmed,
          selected_items: [],
          is_locked: false,
        })
        .select('*')
        .single();

      if (teamErr || !team) {
        throw teamErr ?? new Error('Unable to create team.');
      }

      const typedTeam = team as TeamRow;
      window.localStorage.setItem(
        getTeamStorageKey(session.room_code),
        typedTeam.id
      );
      setTeams((prev) =>
        prev.some((t) => t.id === typedTeam.id) ? prev : [...prev, typedTeam]
      );
      setMyTeamId(typedTeam.id);
      setSelectedIds([]);
    } catch (err) {
      setJoinDirectError(
        err instanceof Error ? err.message : 'Unable to join room.'
      );
    } finally {
      setIsJoiningDirect(false);
    }
  }

  const currentBudget = session?.budget ?? ROUND_BUDGETS.round1;
  const evaluation = useMemo(
    () => evaluateMarketplace(activeSelectedIds),
    [activeSelectedIds]
  );
  const remainingBudget = currentBudget - evaluation.totalSpend;
  const isOverBudget = remainingBudget < 0;

  function handleToggleItem(itemId: MarketplaceItemId) {
    if (myTeam?.is_locked) return;
    const item = ITEM_MAP[itemId];
    const isCurrentlySelected = activeSelectedIds.includes(itemId);

    if (!isCurrentlySelected && item.cost > remainingBudget) {
      setSpeechText(
        `We only have ${formatINR(remainingBudget)} left. Remove an item first before adding ${item.title}.`
      );
      setSpeechKey((k) => k + 1);
      return;
    }

    const nextIds = isCurrentlySelected
      ? activeSelectedIds.filter((id) => id !== itemId)
      : [...activeSelectedIds, itemId];

    setSelectedIds(nextIds);
    setSpeechText(
      isCurrentlySelected ? item.removeReaction : item.addReaction
    );
    setSpeechKey((k) => k + 1);
  }

  async function handleLockInPlan() {
    if (!session || !myTeam || isOverBudget || myTeam.is_locked) return;

    setLockError(null);
    setIsLocking(true);

    try {
      const supabase = getSupabaseClient();
      const { data: updated, error: updateErr } = await supabase
        .from('teams')
        .update({
          selected_items: activeSelectedIds,
          is_locked: true,
        })
        .eq('id', myTeam.id)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      if (updated) {
        const typedUpdated = updated as TeamRow;
        setTeams((prev) =>
          prev.map((t) => (t.id === typedUpdated.id ? typedUpdated : t))
        );
      }
    } catch (err) {
      setLockError(
        err instanceof Error ? err.message : 'Could not lock in your plan.'
      );
    } finally {
      setIsLocking(false);
    }
  }

  const persistedEvaluation = useMemo(
    () =>
      evaluateMarketplace(
        myTeam ? normalizeSelectedItems(myTeam.selected_items) : activeSelectedIds
      ),
    [myTeam, activeSelectedIds]
  );

  if (!isSupabaseConfigured) {
    return (
      <main className="flex-1 p-5">
        <SetupNotice />
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-stone-600 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Connecting to room {roomCode}...
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-stone-200 bg-white p-7 text-center space-y-4">
          <h1 className="text-lg font-semibold text-stone-900">
            Room not found
          </h1>
          <p className="text-sm text-stone-600">
            {error ?? `We could not find room ${roomCode}.`}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-stone-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-stone-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back home
          </Link>
        </div>
      </main>
    );
  }

  if (!myTeam) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-7 shadow-sm space-y-6 animate-fade-slide-up">
          <div className="space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#1E6B52]">
              Room {session.room_code}
            </p>
            <h1 className="text-2xl font-semibold text-stone-900">
              Name your team
            </h1>
            <p className="text-sm text-stone-600">
              Enter your team name to shop Meera&apos;s Classroom Marketplace.
            </p>
          </div>

          <form onSubmit={handleDirectJoin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="direct-team-name"
                className="block text-xs font-semibold text-stone-700"
              >
                Team name
              </label>
              <input
                id="direct-team-name"
                type="text"
                maxLength={40}
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
                placeholder="e.g. Team Horizon"
                autoFocus
                className="w-full rounded-xl border border-stone-300 bg-[#FAF6EE] px-3.5 py-2.5 text-base text-stone-900 placeholder:text-stone-400 focus:border-[#1E6B52] focus:bg-white focus:outline-none"
              />
            </div>

            {joinDirectError && (
              <p className="text-xs font-medium text-[#9B3020] bg-[#FDF6F5] border border-[#E7C2BB] rounded-xl px-3 py-2">
                {joinDirectError}
              </p>
            )}

            <button
              type="submit"
              disabled={isJoiningDirect}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6B52] hover:bg-[#175541] text-white font-semibold py-3 px-5 text-sm transition cursor-pointer"
            >
              {isJoiningDirect ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Joining...
                </>
              ) : (
                <>
                  Enter classroom
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const showStoryBrief =
    session.phase === 'round1' && !briefDismissed && !myTeam.is_locked;
  const showComboBadge =
    activeSelectedIds.length > 0 && evaluation.isSpecialCombo;

  return (
    <main className="flex-1 px-3.5 sm:px-4 py-4 sm:py-8 max-w-4xl w-full mx-auto space-y-4 sm:space-y-5">
      {/* Persistent Team Header */}
      <header className="rounded-xl border border-[#1E3A2F] bg-[#1E3A2F] text-white px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">
            {myTeam.team_name}
          </p>
          <p className="text-[11px] sm:text-xs text-stone-300 font-mono">
            Room {session.room_code}
          </p>
        </div>

        <PhaseLabel phase={session.phase} />
      </header>

      {/* LOBBY */}
      {session.phase === 'lobby' && (
        <section className="space-y-4 animate-fade-slide-up">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            <MeeraAvatar mood="hopeful" size="lg" />
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
                In the Lobby
              </p>
              <h1 className="text-xl sm:text-2xl font-semibold text-stone-900">
                Meet Meera, {myTeam.team_name}
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                You&apos;re connected. When your facilitator starts Round 1,
                you&apos;ll have <strong>₹6,000</strong> to pick from{' '}
                {MARKETPLACE_ITEMS.length} classroom initiatives for Meera and
                her classmates.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Teams in this room ({teams.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {teams.map((t) => (
                <span
                  key={t.id}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                    t.id === myTeam.id
                      ? 'bg-[#EEF6F2] border-[#B6D8C9] text-[#185843]'
                      : 'bg-[#FAF6EE] border-stone-200 text-stone-700'
                  }`}
                >
                  {t.team_name}
                  {t.id === myTeam.id ? ' (You)' : ''}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 30-SECOND STORY BRIEF BEFORE ROUND 1 */}
      {showStoryBrief && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-8 shadow-sm space-y-5 animate-fade-slide-up">
          <div className="flex items-center gap-4 sm:gap-5">
            <MeeraAvatar mood="unsure" size="md" />
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
                30-Second Story Brief · Round 1
              </p>
              <h1 className="text-xl sm:text-2xl font-semibold text-stone-900">
                Before you open the Classroom Marketplace...
              </h1>
            </div>
          </div>

          <blockquote className="rounded-xl border border-stone-200 bg-[#FAF6EE] p-4 sm:p-5 text-sm sm:text-[15px] text-stone-800 leading-relaxed space-y-2">
            <p>
              Meet your class. <strong>Meera</strong> is eager to learn but
              struggles with faded text. <strong>Rohan</strong> is bright, but
              skips class when it feels boring. <strong>Kabir</strong> comes
              straight from school hungry and exhausted. And{' '}
              <strong>your volunteers</strong> care deeply, but many have never
              taught kids who are 3 grades behind.
            </p>
            <p className="font-semibold text-stone-900">
              You have ₹6,000 for the month. Make Meera&apos;s classroom work.
            </p>
          </blockquote>

          <button
            type="button"
            onClick={() => setBriefDismissed(true)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A2F] hover:bg-[#162C23] text-white font-semibold py-3.5 px-6 text-sm sm:text-base transition cursor-pointer"
          >
            Open Classroom Marketplace
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* ROUND 1 & ROUND 2: STICKY MEERA COMPANION + MARKETPLACE CARDS */}
      {(session.phase === 'round1' || session.phase === 'round2') &&
        !showStoryBrief && (
          <section className="space-y-5 pb-20 sm:pb-6 animate-fade-slide-up">
            {session.phase === 'round1' && !myTeam.is_locked && (
              <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                <span>
                  Tap cards to add or remove ({activeSelectedIds.length}/
                  {MARKETPLACE_ITEMS.length} selected).
                </span>
                <button
                  type="button"
                  onClick={() => setBriefDismissed(false)}
                  className="underline underline-offset-4 hover:text-stone-900 shrink-0 cursor-pointer"
                >
                  Story brief
                </button>
              </div>
            )}

            {session.phase === 'round2' && (
              <div className="rounded-xl border border-[#B6D8C9] bg-[#F5FAF7] px-3.5 py-2.5 text-xs sm:text-sm text-[#185843]">
                <span className="font-semibold">
                  Crowdfunding unlocked (₹19,000)!
                </span>{' '}
                Your Round 1 selections are kept. Add what you had to cut and
                lock in your plan.
              </div>
            )}

            {/* STICKY MEERA COMPANION CARD (Compact on Mobile) */}
            <div
              className={`sticky top-2 z-20 rounded-2xl border p-3 sm:p-4 shadow-md backdrop-blur-md transition-colors ${
                isOverBudget
                  ? 'border-[#E7C2BB] bg-[#FDF6F5]/95'
                  : 'border-stone-200 bg-white/95'
              }`}
            >
              <div className="flex items-start gap-3 sm:gap-4">
                <MeeraAvatar mood={evaluation.mood} size="md" />

                <div className="flex-1 min-w-0 space-y-2">
                  {/* Happiness Meter + Remaining Budget */}
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-1.5 text-[11px] sm:text-xs">
                        <span className="font-semibold text-stone-800 truncate">
                          Meera · {getMoodLabel(evaluation.mood)}
                        </span>
                        <span className="font-mono font-semibold text-stone-900 shrink-0">
                          {evaluation.happiness}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 sm:h-2 w-full rounded-full bg-stone-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            evaluation.happiness >= 95
                              ? 'bg-[#1E6B52]'
                              : evaluation.happiness >= 76
                                ? 'bg-[#2C8265]'
                                : evaluation.happiness >= 56
                                  ? 'bg-[#C4761A]'
                                  : 'bg-[#B93E2C]'
                          }`}
                          style={{ width: `${evaluation.happiness}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-2.5 border-l border-stone-200">
                      <p className="text-[10px] sm:text-[11px] text-stone-500 leading-none">
                        Left
                      </p>
                      <p
                        className={`text-base sm:text-xl font-semibold font-mono tabular-nums mt-0.5 ${
                          isOverBudget
                            ? 'text-[#9B3020]'
                            : remainingBudget === 0
                              ? 'text-[#185843]'
                              : 'text-stone-900'
                        }`}
                      >
                        {formatINR(remainingBudget)}
                      </p>
                    </div>
                  </div>

                  {/* Speech Bubble + Combo Alert Badge */}
                  <div
                    key={speechKey}
                    className="rounded-xl border border-stone-200 bg-[#FAF6EE] px-3 py-2 space-y-1 animate-speech-bounce"
                  >
                    {showComboBadge && (
                      <div className="flex items-center gap-1.5">
                        {evaluation.status === 'pass' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#E5F5EC] border border-[#B6D8C9] px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#185843]">
                            <Sparkles className="w-3 h-3" />
                            Combo: {evaluation.comboTitle}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100/80 border border-amber-300 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-amber-900">
                            <AlertTriangle className="w-3 h-3 text-amber-700" />
                            Combo Alert: {evaluation.comboTitle}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-xs sm:text-sm text-stone-800 leading-snug">
                      <span className="font-semibold text-[#1E3A2F]">
                        Meera:{' '}
                      </span>
                      &ldquo;{speechText}&rdquo;
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Locked Banner */}
            {myTeam.is_locked && (
              <div className="rounded-xl border border-[#B6D8C9] bg-[#F5FAF7] p-4 flex items-start gap-3 animate-pop-in">
                <Check className="w-4 h-4 text-[#185843] shrink-0 mt-0.5" />
                <div className="text-sm text-[#185843]">
                  <p className="font-semibold">
                    Classroom plan locked in ({activeSelectedIds.length} items ·{' '}
                    {formatINR(evaluation.totalSpend)})
                  </p>
                  <p className="text-xs mt-0.5 opacity-90">
                    Waiting for your facilitator to start the 4-week story
                    playback.
                  </p>
                </div>
              </div>
            )}

            {/* 4 Marketplace Categories */}
            <div className="space-y-6">
              {CATEGORIES_META.map((cat) => {
                const items = MARKETPLACE_ITEMS.filter(
                  (i) => i.category === cat.key
                );
                const categoryScore = evaluation.categoryScores[cat.key];

                return (
                  <div key={cat.key} className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2 border-b border-stone-200 pb-1.5">
                      <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-800">
                        {cat.title}
                      </h2>
                      <span className="font-mono text-xs text-stone-500">
                        {categoryScore}% funded
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {items.map((item) => {
                        const Icon = ITEM_ICONS[item.id];
                        const isSelected = activeSelectedIds.includes(item.id);
                        const cannotAfford =
                          !isSelected && item.cost > remainingBudget;
                        const isDisabled = myTeam.is_locked || cannotAfford;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={myTeam.is_locked}
                            aria-pressed={isSelected}
                            onClick={() => handleToggleItem(item.id)}
                            className={`text-left rounded-xl border p-4 transition-all active:scale-[0.99] flex items-start gap-3.5 ${
                              isSelected
                                ? 'border-[#1E3A2F] bg-[#F5FAF7] ring-1 ring-[#1E3A2F] shadow-xs'
                                : cannotAfford
                                  ? 'border-stone-200 bg-stone-50/70 opacity-60'
                                  : 'border-stone-200 bg-white hover:border-stone-300 shadow-xs'
                            } ${
                              isDisabled && !cannotAfford
                                ? 'cursor-not-allowed opacity-75'
                                : cannotAfford
                                  ? 'cursor-not-allowed'
                                  : 'cursor-pointer'
                            }`}
                          >
                            <div
                              className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                isSelected
                                  ? 'bg-[#1E3A2F] border-[#1E3A2F] text-white'
                                  : 'bg-[#FAF6EE] border-stone-200 text-stone-700'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                <Icon className="w-4 h-4" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-semibold text-stone-900 leading-snug">
                                  {item.title}
                                </span>
                                <span
                                  className={`font-mono text-xs font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                                    isSelected
                                      ? 'bg-[#1E3A2F] text-white'
                                      : 'bg-[#FAF6EE] text-stone-800 border border-stone-200'
                                  }`}
                                >
                                  {formatINR(item.cost)}
                                </span>
                              </div>
                              <p className="text-xs text-stone-600 leading-relaxed">
                                {item.subtitle}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {lockError && (
              <p className="text-xs font-medium text-[#9B3020] bg-[#FDF6F5] border border-[#E7C2BB] rounded-xl px-4 py-3">
                {lockError}
              </p>
            )}

            {!myTeam.is_locked && (
              <div className="sticky bottom-3 z-20 sm:static">
                <button
                  type="button"
                  disabled={isOverBudget || isLocking}
                  onClick={handleLockInPlan}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A2F] hover:bg-[#162C23] active:scale-[0.99] disabled:bg-stone-300 text-white font-semibold py-3.5 px-6 text-sm sm:text-base transition cursor-pointer disabled:cursor-not-allowed shadow-lg sm:shadow-xs"
                >
                  {isLocking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Locking in plan...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      Lock in plan ({activeSelectedIds.length} items ·{' '}
                      {formatINR(evaluation.totalSpend)} /{' '}
                      {formatINR(currentBudget)})
                    </>
                  )}
                </button>
              </div>
            )}
          </section>
        )}

      {/* RESULTS 1 & RESULTS 2 */}
      {(session.phase === 'results1' || session.phase === 'results2') && (
        <FourWeekSimulation
          key={session.phase}
          teamName={myTeam.team_name}
          roundNumber={session.phase === 'results1' ? 1 : 2}
          evaluation={persistedEvaluation}
        />
      )}
    </main>
  );
}

function PhaseLabel({ phase }: { phase: SessionRow['phase'] }) {
  const labels: Record<SessionRow['phase'], string> = {
    lobby: 'Lobby',
    round1: 'Round 1 · ₹6,000',
    results1: 'Round 1 Results',
    round2: 'Round 2 · ₹19,000',
    results2: 'Final Debrief',
  };

  return (
    <span className="text-xs font-medium text-amber-200 bg-white/10 border border-white/15 px-2.5 py-1 rounded-lg">
      {labels[phase]}
    </span>
  );
}
