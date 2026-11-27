'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Loader2, Presentation, Users } from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  generateRoomCode,
  getTeamStorageKey,
  normalizeRoomCode,
  ROUND_BUDGETS,
} from '@/lib/game-logic';
import { MeeraAvatar } from './MeeraAvatar';
import { SetupNotice } from './SetupNotice';

interface LandingClientProps {
  initialRoomCode?: string;
}

export function LandingClient({ initialRoomCode = '' }: LandingClientProps) {
  const router = useRouter();

  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomCode);
  const [teamNameInput, setTeamNameInput] = useState('');
  const [isHosting, setIsHosting] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [hostError, setHostError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  async function handleHostSession() {
    if (!isSupabaseConfigured) {
      setHostError('Supabase is not configured yet.');
      return;
    }

    setHostError(null);
    setIsHosting(true);

    try {
      const supabase = getSupabaseClient();
      let createdCode: string | null = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        const candidate = generateRoomCode();
        const { data, error } = await supabase
          .from('sessions')
          .insert({
            room_code: candidate,
            phase: 'lobby',
            budget: ROUND_BUDGETS.round1,
          })
          .select('room_code')
          .single();

        if (!error && data) {
          createdCode = data.room_code;
          break;
        }

        if (error && error.code !== '23505') {
          throw error;
        }
      }

      if (!createdCode) {
        throw new Error('Could not generate a unique room code. Please try again.');
      }

      router.push(`/host/${encodeURIComponent(createdCode)}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to create session.';
      setHostError(message);
      setIsHosting(false);
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setJoinError('Supabase is not configured yet.');
      return;
    }

    const normalizedCode = normalizeRoomCode(roomCodeInput);
    const trimmedTeam = teamNameInput.trim();

    if (!normalizedCode) {
      setJoinError('Enter the room code shared by your facilitator.');
      return;
    }
    if (trimmedTeam.length < 2) {
      setJoinError('Enter a team name (at least 2 characters).');
      return;
    }

    setJoinError(null);
    setIsJoining(true);

    try {
      const supabase = getSupabaseClient();

      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .select('id, room_code')
        .eq('room_code', normalizedCode)
        .maybeSingle();

      if (sessionError) {
        throw sessionError;
      }

      if (!session) {
        setJoinError(
          `Room "${normalizedCode}" was not found. Check the code with your facilitator.`
        );
        setIsJoining(false);
        return;
      }

      const { data: team, error: teamError } = await supabase
        .from('teams')
        .insert({
          session_id: session.id,
          team_name: trimmedTeam,
          selected_items: [],
          is_locked: false,
        })
        .select('id')
        .single();

      if (teamError || !team) {
        throw teamError ?? new Error('Unable to join room.');
      }

      window.localStorage.setItem(
        getTeamStorageKey(session.room_code),
        team.id
      );

      router.push(`/play/${encodeURIComponent(session.room_code)}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to join the room.';
      setJoinError(message);
      setIsJoining(false);
    }
  }

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-14">
      <div className="w-full max-w-4xl space-y-6 sm:space-y-8">
        <header className="space-y-4 sm:space-y-5">
          <div className="flex items-center gap-3.5 sm:gap-5">
            <MeeraAvatar mood="hopeful" size="md" />
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                10-Minute Volunteer Simulation
              </div>
              <h1 className="text-2xl sm:text-5xl font-semibold tracking-tight text-stone-900">
                Build the Classroom
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-lg text-stone-600 max-w-2xl leading-relaxed">
            Shop the Classroom Marketplace for Meera. Choose from 13 initiatives
            on a tight ₹6,000 budget, watch Meera react to every decision, and
            unlock ₹19,000 in crowdfunding to build a thriving room.
          </p>

          <div className="grid gap-2.5 sm:gap-3 sm:grid-cols-3 pt-1">
            {[
              {
                num: '01',
                title: 'Round 1 · ₹6,000',
                desc: 'Pick from 13 items and see what combos backfire.',
              },
              {
                num: '02',
                title: '4-Week Playback',
                desc: 'Watch what happens to Meera, Rohan, and Kabir.',
              },
              {
                num: '03',
                title: 'Round 2 · ₹19,000',
                desc: 'Unlock crowdfunding to fund all 13 initiatives.',
              },
            ].map((beat) => (
              <div
                key={beat.num}
                className="rounded-xl border border-stone-200/90 bg-white/85 px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-start gap-2.5 sm:gap-3"
              >
                <span className="font-mono text-xs font-semibold text-[#C85A32] pt-0.5">
                  {beat.num}
                </span>
                <div>
                  <p className="text-xs font-semibold text-stone-900">
                    {beat.title}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">{beat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </header>

        {!isSupabaseConfigured && <SetupNotice />}

        <div className="grid gap-6 md:grid-cols-2 items-stretch">
          <section className="md:order-2 rounded-2xl border border-stone-200 bg-white p-6 sm:p-7 shadow-sm flex flex-col justify-between space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1E6B52]">
                <Users className="w-3.5 h-3.5" />
                Team Captain
              </div>
              <h2 className="text-xl font-semibold text-stone-900">
                Join a room
              </h2>
              <p className="text-sm text-stone-600">
                One captain per team connects here using the room code on the
                big screen.
              </p>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="room-code"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Room code
                </label>
                <input
                  id="room-code"
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) =>
                    setRoomCodeInput(e.target.value.toUpperCase())
                  }
                  placeholder="CLS-482"
                  autoComplete="off"
                  className="w-full rounded-xl border border-stone-300 bg-[#FAF6EE] px-3.5 py-2.5 font-mono text-base uppercase tracking-widest text-stone-900 placeholder:text-stone-400 focus:border-[#1E6B52] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E6B52]/15"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="team-name"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Team name
                </label>
                <input
                  id="team-name"
                  type="text"
                  maxLength={40}
                  value={teamNameInput}
                  onChange={(e) => setTeamNameInput(e.target.value)}
                  placeholder="e.g. Room 4 Volunteers"
                  className="w-full rounded-xl border border-stone-300 bg-[#FAF6EE] px-3.5 py-2.5 text-base text-stone-900 placeholder:text-stone-400 focus:border-[#1E6B52] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E6B52]/15"
                />
              </div>

              {joinError && (
                <p className="text-xs font-medium text-[#9B3020] bg-[#FDF6F5] border border-[#E7C2BB] rounded-xl px-3 py-2">
                  {joinError}
                </p>
              )}

              <button
                type="submit"
                disabled={isJoining || !isSupabaseConfigured}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E6B52] hover:bg-[#175541] active:scale-[0.99] disabled:bg-stone-300 text-white font-semibold py-3 px-5 text-sm transition cursor-pointer disabled:cursor-not-allowed"
              >
                {isJoining ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Joining classroom...
                  </>
                ) : (
                  <>
                    Enter classroom
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </section>

          <section className="md:order-1 rounded-2xl border border-[#1E3A2F] bg-[#1E3A2F] text-stone-100 p-6 sm:p-7 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Presentation className="w-3.5 h-3.5" />
                Facilitator
              </div>
              <h2 className="text-xl font-semibold text-white">
                Host a live session
              </h2>
              <p className="text-sm text-stone-200/90 leading-relaxed">
                Launch the shared room board for your projector. Watch teams
                shop the marketplace, reveal their triggered Combos on the
                Failure Board, and unlock Round 2 crowdfunding.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/15">
              {hostError && (
                <p className="text-xs font-medium text-rose-100 bg-rose-900/60 border border-rose-400/40 rounded-xl px-3 py-2">
                  {hostError}
                </p>
              )}

              <button
                type="button"
                onClick={handleHostSession}
                disabled={isHosting || !isSupabaseConfigured}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FAF6EE] hover:bg-white active:scale-[0.99] disabled:bg-stone-400 text-stone-900 font-semibold py-3 px-5 text-sm transition cursor-pointer disabled:cursor-not-allowed"
              >
                {isHosting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating room...
                  </>
                ) : (
                  <>
                    Host a session
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
