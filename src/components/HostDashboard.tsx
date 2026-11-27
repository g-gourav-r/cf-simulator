'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  Lock,
  Play,
  Users,
} from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  evaluateMarketplace,
  formatINR,
  getMoodLabel,
  getPhaseLabel,
  MARKETPLACE_ITEMS,
  normalizeRoomCode,
  normalizeSelectedItems,
  ROUND_BUDGETS,
} from '@/lib/game-logic';
import type { SessionPhase, SessionRow, TeamRow } from '@/types/game';
import { MeeraAvatar } from './MeeraAvatar';
import { SetupNotice } from './SetupNotice';

interface HostDashboardProps {
  rawRoomCode: string;
}

interface Round1Snapshot {
  avgHappiness: number;
}

const PHASE_STEPS: { key: SessionPhase; label: string }[] = [
  { key: 'lobby', label: 'Lobby' },
  { key: 'round1', label: 'Round 1' },
  { key: 'results1', label: 'Failure Board' },
  { key: 'round2', label: 'Round 2' },
  { key: 'results2', label: 'Final Debrief' },
];

function getSnapshotStorageKey(roomCode: string): string {
  return `btc_r1_snapshot_${roomCode}`;
}

export function HostDashboard({ rawRoomCode }: HostDashboardProps) {
  const roomCode = normalizeRoomCode(decodeURIComponent(rawRoomCode));

  const [session, setSession] = useState<SessionRow | null>(null);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingPhase, setIsUpdatingPhase] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [round1Snapshot, setRound1Snapshot] = useState<Round1Snapshot | null>(
    null
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;

    async function fetchInitialData() {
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
          setError(`No session found for room code "${roomCode}".`);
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
        setTeams((teamsData ?? []) as TeamRow[]);

        const savedSnapshot = window.sessionStorage.getItem(
          getSnapshotStorageKey(typedSession.room_code)
        );
        if (savedSnapshot) {
          try {
            setRound1Snapshot(JSON.parse(savedSnapshot) as Round1Snapshot);
          } catch {
            // ignore malformed cache
          }
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load facilitator room.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchInitialData();

    return () => {
      active = false;
    };
  }, [roomCode]);

  useEffect(() => {
    if (!isSupabaseConfigured || !session?.id) return;

    const supabase = getSupabaseClient();
    const sessionId = session.id;

    const channel = supabase
      .channel(`host-room-${sessionId}`)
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
            setSession(payload.new as SessionRow);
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

  const evaluatedTeams = useMemo(
    () =>
      teams.map((team) => {
        const selectedIds = normalizeSelectedItems(team.selected_items);
        return {
          team,
          evaluation: evaluateMarketplace(selectedIds),
        };
      }),
    [teams]
  );

  const avgHappiness = useMemo(() => {
    if (evaluatedTeams.length === 0) return 0;
    const total = evaluatedTeams.reduce(
      (sum, item) => sum + item.evaluation.happiness,
      0
    );
    return Math.round(total / evaluatedTeams.length);
  }, [evaluatedTeams]);

  async function handleCopyJoinLink() {
    const joinUrl = `${window.location.origin}/play/${encodeURIComponent(roomCode)}`;
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      window.prompt('Copy this join link for your teams:', joinUrl);
    }
  }

  async function advancePhase(
    nextPhase: SessionPhase,
    nextBudget?: number,
    resetLocks = false
  ) {
    if (!session) return;
    setIsUpdatingPhase(true);
    setError(null);

    try {
      if (session.phase === 'results1' && nextPhase === 'round2') {
        const snapshot: Round1Snapshot = { avgHappiness };
        setRound1Snapshot(snapshot);
        window.sessionStorage.setItem(
          getSnapshotStorageKey(session.room_code),
          JSON.stringify(snapshot)
        );
      }

      const supabase = getSupabaseClient();

      if (resetLocks) {
        const { error: resetErr } = await supabase
          .from('teams')
          .update({ is_locked: false })
          .eq('session_id', session.id);
        if (resetErr) throw resetErr;
      }

      const updatePayload: { phase: SessionPhase; budget?: number } = {
        phase: nextPhase,
      };
      if (typeof nextBudget === 'number') {
        updatePayload.budget = nextBudget;
      }

      const { data: updatedSession, error: updateErr } = await supabase
        .from('sessions')
        .update(updatePayload)
        .eq('id', session.id)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      if (updatedSession) {
        setSession(updatedSession as SessionRow);
      }
      if (resetLocks) {
        setTeams((prev) => prev.map((t) => ({ ...t, is_locked: false })));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to advance phase.'
      );
    } finally {
      setIsUpdatingPhase(false);
    }
  }

  const lockedCount = useMemo(
    () => teams.filter((t) => t.is_locked).length,
    [teams]
  );

  const lockProgressPercent =
    teams.length > 0 ? Math.round((lockedCount / teams.length) * 100) : 0;

  const thrivingCount = useMemo(
    () =>
      evaluatedTeams.filter((item) => item.evaluation.status === 'pass').length,
    [evaluatedTeams]
  );

  if (!isSupabaseConfigured) {
    return (
      <main className="flex-1 p-6">
        <SetupNotice />
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-stone-600 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading room...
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

  const showResults =
    session.phase === 'results1' || session.phase === 'results2';
  const isResults2 = session.phase === 'results2';

  return (
    <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 max-w-7xl w-full mx-auto space-y-6">
      {/* Chalkboard Header */}
      <header className="rounded-2xl border border-[#1E3A2F] bg-[#1E3A2F] text-white p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs text-stone-300">
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Link>
            <span>/</span>
            <span className="text-amber-300 font-medium">
              Facilitator Dashboard
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-300">
                Join with room code
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold font-mono tracking-widest text-white">
                {session.room_code}
              </h1>
            </div>

            <button
              type="button"
              onClick={handleCopyJoinLink}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="text-emerald-200">Join link copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-stone-200" />
                  Copy join link
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="text-left sm:text-right">
            <p className="text-xs text-stone-300">
              {getPhaseLabel(session.phase)}
            </p>
            <p className="text-lg font-semibold text-amber-300 font-mono">
              Budget: {formatINR(session.budget)}
            </p>
          </div>

          <PhaseActionButton
            phase={session.phase}
            isUpdating={isUpdatingPhase}
            onAdvance={advancePhase}
          />
        </div>
      </header>

      {/* Stage Stepper */}
      <nav
        aria-label="Simulation stages"
        className="flex items-center gap-2 overflow-x-auto border-b border-stone-200 pb-3 text-xs whitespace-nowrap"
      >
        {PHASE_STEPS.map((step, idx) => {
          const currentIdx = PHASE_STEPS.findIndex(
            (s) => s.key === session.phase
          );
          const isCurrent = step.key === session.phase;
          const isDone = idx < currentIdx;

          return (
            <div key={step.key} className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  isCurrent
                    ? 'bg-stone-900 text-white font-semibold'
                    : isDone
                      ? 'text-[#1E6B52] font-semibold'
                      : 'text-stone-400'
                }`}
              >
                {idx + 1}. {step.label}
              </span>
              {idx < PHASE_STEPS.length - 1 && (
                <span className="text-stone-300">·</span>
              )}
            </div>
          );
        })}
      </nav>

      {error && (
        <div className="rounded-xl border border-[#E7C2BB] bg-[#FDF6F5] px-4 py-3 text-sm text-[#9B3020]">
          {error}
        </div>
      )}

      {/* Results 1 Debrief Callout */}
      {session.phase === 'results1' && (
        <section className="rounded-2xl border border-[#E7C2BB] border-l-4 border-l-[#B93E2C] bg-white p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-slide-up">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9B3020]">
              Round 1 Failure Board · {formatINR(ROUND_BUDGETS.round1)} Tight
              Budget
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold text-stone-900">
              Every team built a different classroom, and every team still hit
              a wall.
            </h2>
            <p className="text-sm text-stone-600 max-w-3xl leading-relaxed">
              With ₹6,000, you&apos;re forced to choose which part of a
              child&apos;s day to sacrifice. Room average happiness:{' '}
              <strong className="font-mono text-[#9B3020]">
                {avgHappiness}%
              </strong>
              .
            </p>
          </div>
        </section>
      )}

      {/* Results 2 Green Crowdfunding Board Header */}
      {isResults2 && (
        <section className="rounded-2xl border border-[#B6D8C9] border-l-4 border-l-[#1E6B52] bg-[#F5FAF7] p-6 shadow-xs space-y-4 animate-fade-slide-up">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#185843]">
                Final Debrief · Crowdfunding Unlocked (
                {formatINR(ROUND_BUDGETS.round2)})
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                {thrivingCount} of {teams.length} classrooms reached thriving!
              </h2>
            </div>

            {round1Snapshot && (
              <div className="rounded-xl border border-[#B6D8C9] bg-white px-4 py-2 text-xs font-medium text-stone-700">
                Room happiness:{' '}
                <span className="font-mono text-[#9B3020] font-semibold">
                  {round1Snapshot.avgHappiness}%
                </span>{' '}
                →{' '}
                <span className="font-mono text-[#185843] font-semibold">
                  {avgHappiness}%
                </span>
              </div>
            )}
          </div>

          <p className="text-sm text-stone-700 max-w-3xl leading-relaxed">
            With ₹19,000 crowdfunded across all {MARKETPLACE_ITEMS.length}{' '}
            initiatives, volunteers don&apos;t have to sacrifice nutrition for
            textbooks, or training for field trips. Every piece reinforces
            Meera&apos;s whole day.
          </p>
        </section>
      )}

      {/* Live Results Grid OR Live Team Roster */}
      {showResults ? (
        <section className="space-y-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Classroom Outcomes ({teams.length} Teams)
          </h2>

          {teams.length === 0 ? (
            <EmptyTeamsCard />
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {evaluatedTeams.map(({ team, evaluation }) => {
                const isPass = evaluation.status === 'pass';

                return (
                  <article
                    key={team.id}
                    className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between space-y-4 animate-fade-slide-up ${
                      isResults2 && isPass
                        ? 'border-[#9FD0BA] bg-[#F5FAF7]'
                        : isPass
                          ? 'border-[#B6D8C9] bg-white'
                          : 'border-stone-200 bg-white'
                    }`}
                  >
                    <div className="space-y-3.5">
                      {/* Team Header + Meera Mini Avatar */}
                      <div className="flex items-center gap-3.5">
                        <MeeraAvatar mood={evaluation.mood} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-semibold text-stone-900 truncate">
                              {team.team_name}
                            </h3>
                            <span
                              className={`font-mono text-xs font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                                isPass
                                  ? 'bg-[#E5F5EC] text-[#185843]'
                                  : 'bg-[#FDF3F1] text-[#9B3020]'
                              }`}
                            >
                              {evaluation.happiness}%
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 mt-0.5">
                            Meera: {getMoodLabel(evaluation.mood)} ·{' '}
                            <span className="font-mono">
                              {evaluation.selectedIds.length}/
                              {MARKETPLACE_ITEMS.length} items
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Happiness Bar */}
                      <div className="h-2 w-full rounded-full bg-stone-200/75 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            isPass ? 'bg-[#1E6B52]' : 'bg-[#B93E2C]'
                          }`}
                          style={{ width: `${evaluation.happiness}%` }}
                        />
                      </div>

                      {/* Combo Badge + Message */}
                      <div className="pt-1 space-y-1.5">
                        <span
                          className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-md border ${
                            isPass
                              ? 'bg-[#E5F5EC] text-[#185843] border-[#B6D8C9]'
                              : 'bg-[#FDF3F1] text-[#9B3020] border-[#E7C2BB]'
                          }`}
                        >
                          {evaluation.comboTitle}
                        </span>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          {evaluation.message}
                        </p>
                      </div>
                    </div>

                    {/* Spend Summary */}
                    <div className="pt-3 border-t border-stone-200/70 flex items-center justify-between text-xs text-stone-500">
                      <span>Budget used</span>
                      <span className="font-mono font-semibold text-stone-800">
                        {formatINR(evaluation.totalSpend)} /{' '}
                        {formatINR(session.budget)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Round 1 Facilitator Closing Prompt + Unlock Button */}
          {session.phase === 'results1' && (
            <div className="rounded-2xl border border-[#1E3A2F] bg-[#1E3A2F] text-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm">
              <p className="text-base sm:text-lg font-medium leading-relaxed max-w-3xl">
                &ldquo;Every team built a different classroom, and every team
                still hit a wall. With ₹6,000, you&apos;re forced to choose
                which part of a child&apos;s day to sacrifice.&rdquo;
              </p>

              <button
                type="button"
                disabled={isUpdatingPhase}
                onClick={() =>
                  advancePhase('round2', ROUND_BUDGETS.round2, true)
                }
                className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FAF6EE] hover:bg-white text-stone-900 font-semibold px-5 py-3 text-sm transition cursor-pointer"
              >
                Unlock Crowdfunding (₹19,000)
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-stone-600" />
              <h2 className="text-base font-semibold text-stone-900">
                Joined Teams ({teams.length})
              </h2>
            </div>

            {session.phase !== 'lobby' && teams.length > 0 && (
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className="h-full bg-[#1E6B52] transition-all duration-500"
                    style={{ width: `${lockProgressPercent}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-stone-700 font-mono">
                  {lockedCount}/{teams.length} locked
                </span>
              </div>
            )}
          </div>

          {teams.length === 0 ? (
            <EmptyTeamsCard />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    team.is_locked
                      ? 'border-[#B6D8C9] bg-[#F5FAF7]'
                      : 'border-stone-200 bg-[#FAF6EE]'
                  }`}
                >
                  <p className="font-medium text-sm text-stone-900 truncate">
                    {team.team_name}
                  </p>

                  {session.phase === 'lobby' ? (
                    <span className="text-xs text-stone-500 shrink-0">
                      Ready
                    </span>
                  ) : team.is_locked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#185843] shrink-0">
                      <Lock className="w-3 h-3" />
                      Locked in
                    </span>
                  ) : (
                    <span className="text-xs text-[#965810] shrink-0">
                      Shopping...
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function PhaseActionButton({
  phase,
  isUpdating,
  onAdvance,
}: {
  phase: SessionPhase;
  isUpdating: boolean;
  onAdvance: (
    nextPhase: SessionPhase,
    nextBudget?: number,
    resetLocks?: boolean
  ) => void;
}) {
  if (phase === 'lobby') {
    return (
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onAdvance('round1', ROUND_BUDGETS.round1)}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FAF6EE] hover:bg-white active:scale-[0.99] disabled:bg-stone-400 text-stone-900 font-semibold px-5 py-2.5 text-sm transition cursor-pointer"
      >
        {isUpdating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Play className="w-3.5 h-3.5" />
        )}
        Start Round 1
      </button>
    );
  }

  if (phase === 'round1') {
    return (
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onAdvance('results1')}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C85A32] hover:bg-[#B04B27] active:scale-[0.99] disabled:bg-stone-400 text-white font-semibold px-5 py-2.5 text-sm transition cursor-pointer"
      >
        {isUpdating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <ArrowRight className="w-4 h-4" />
        )}
        Run simulation &amp; show failure board
      </button>
    );
  }

  if (phase === 'results1') {
    return (
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onAdvance('round2', ROUND_BUDGETS.round2, true)}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FAF6EE] hover:bg-white active:scale-[0.99] disabled:bg-stone-400 text-stone-900 font-semibold px-5 py-2.5 text-sm transition cursor-pointer"
      >
        {isUpdating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <ArrowRight className="w-4 h-4" />
        )}
        Unlock Crowdfunding (₹19,000)
      </button>
    );
  }

  if (phase === 'round2') {
    return (
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => onAdvance('results2')}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FAF6EE] hover:bg-white active:scale-[0.99] disabled:bg-stone-400 text-stone-900 font-semibold px-5 py-2.5 text-sm transition cursor-pointer"
      >
        {isUpdating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <ArrowRight className="w-4 h-4" />
        )}
        Run simulation &amp; show final debrief
      </button>
    );
  }

  return (
    <span className="text-xs font-semibold text-emerald-200 px-3 py-2 rounded-xl bg-white/10 border border-white/20">
      Session complete
    </span>
  );
}

function EmptyTeamsCard() {
  return (
    <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF6EE] p-8 text-center space-y-1">
      <p className="text-sm font-semibold text-stone-700">
        Waiting for teams to join
      </p>
      <p className="text-xs text-stone-500">
        Share the room code or copy the join link above for team captains.
      </p>
    </div>
  );
}
