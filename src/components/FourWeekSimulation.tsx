'use client';

import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sun } from 'lucide-react';
import type { MarketplaceEvaluation, MeeraMood } from '@/types/game';
import {
  CATEGORIES_META,
  formatINR,
  getMoodLabel,
  ITEM_MAP,
  MARKETPLACE_ITEMS,
} from '@/lib/game-logic';
import { MeeraAvatar } from './MeeraAvatar';

interface FourWeekSimulationProps {
  teamName: string;
  roundNumber: 1 | 2;
  evaluation: MarketplaceEvaluation;
}

export function FourWeekSimulation({
  teamName,
  roundNumber,
  evaluation,
}: FourWeekSimulationProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const TOTAL_MS = 10000;

  useEffect(() => {
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      const next = Math.min(TOTAL_MS, Date.now() - startedAt);
      setElapsedMs(next);
      if (next >= TOTAL_MS) {
        window.clearInterval(interval);
      }
    }, 80);

    return () => window.clearInterval(interval);
  }, [roundNumber, evaluation.selectedIds.length, runKey]);

  const isComplete = elapsedMs >= TOTAL_MS;
  const currentWeek = useMemo(() => {
    if (elapsedMs < 2500) return 1;
    if (elapsedMs < 5200) return 2;
    if (elapsedMs < 7800) return 3;
    return 4;
  }, [elapsedMs]);

  const activeMood: MeeraMood = useMemo(() => {
    if (currentWeek === 1) return 'hopeful';
    if (currentWeek === 2) {
      return evaluation.status === 'pass' ? 'happy' : 'unsure';
    }
    return evaluation.mood;
  }, [currentWeek, evaluation.mood, evaluation.status]);

  const activeHappiness = useMemo(() => {
    if (currentWeek === 1) return 65;
    if (currentWeek === 2) return Math.round((65 + evaluation.happiness) / 2);
    return evaluation.happiness;
  }, [currentWeek, evaluation.happiness]);

  const progressPercent = Math.min(100, Math.round((elapsedMs / TOTAL_MS) * 100));

  if (isComplete) {
    const isPass = evaluation.status === 'pass';

    return (
      <div className="space-y-5 animate-fade-slide-up">
        <div
          className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm ${
            isPass
              ? 'border-[#B6D8C9] border-t-4 border-t-[#1E6B52]'
              : 'border-[#E7C2BB] border-t-4 border-t-[#B93E2C]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <span
              className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md ${
                isPass
                  ? 'bg-[#EEF6F2] text-[#185843]'
                  : 'bg-[#FDF3F1] text-[#9B3020]'
              }`}
            >
              Week 4 Verdict · Round {roundNumber} · {teamName}
            </span>

            <button
              type="button"
              onClick={() => {
                setElapsedMs(0);
                setRunKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 border border-stone-200 hover:bg-stone-50 rounded-lg px-3 py-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay story
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <MeeraAvatar mood={evaluation.mood} size="lg" />

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
                  {evaluation.comboTitle}
                </h2>
                <span
                  className={`font-mono text-sm font-semibold px-2.5 py-1 rounded-lg ${
                    isPass
                      ? 'bg-[#EEF6F2] text-[#185843]'
                      : 'bg-[#FDF3F1] text-[#9B3020]'
                  }`}
                >
                  Meera&apos;s Happiness: {evaluation.happiness}% (
                  {getMoodLabel(evaluation.mood)})
                </span>
              </div>

              <p className="text-[15px] text-stone-700 leading-relaxed pt-1">
                {evaluation.message}
              </p>
            </div>
          </div>

          {/* 4 Category Mini-Bars */}
          <div className="mt-6 pt-5 border-t border-stone-100 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Category Coverage ({evaluation.selectedIds.length} of{' '}
              {MARKETPLACE_ITEMS.length} items funded)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {CATEGORIES_META.map((cat) => {
                const score = evaluation.categoryScores[cat.key];
                return (
                  <div key={cat.key} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-stone-700">
                        {cat.title}
                      </span>
                      <span className="font-mono font-semibold text-stone-900">
                        {score}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          score >= 80
                            ? 'bg-[#1E6B52]'
                            : score >= 40
                              ? 'bg-[#C4761A]'
                              : 'bg-[#B93E2C]'
                        }`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* What Got Left Behind */}
          <div className="mt-6 pt-5 border-t border-stone-100 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              {evaluation.missingIds.length === 0
                ? `All ${MARKETPLACE_ITEMS.length} classroom initiatives funded!`
                : `What got left behind (${evaluation.missingIds.length} items)`}
            </p>

            {evaluation.missingIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {evaluation.missingIds.map((id) => {
                  const item = ITEM_MAP[id];
                  return (
                    <span
                      key={id}
                      className="text-xs px-2.5 py-1 rounded-lg bg-[#FDF6F5] text-[#9B3020] border border-[#E7C2BB]"
                    >
                      {item.title}{' '}
                      <span className="font-mono opacity-80">
                        ({formatINR(item.cost)})
                      </span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Weeks 2 & 3 Event Recap */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Month 1 Classroom Story
            </h3>
            <span className="text-[11px] text-stone-400">
              Key turning points
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <StoryEventBox
              weekLabel="Week 2"
              title={evaluation.week2Event.title}
              narrative={evaluation.week2Event.narrative}
              missingItemTitle={evaluation.week2Event.missingItemTitle}
              isGood={isPass}
            />
            <StoryEventBox
              weekLabel="Week 3"
              title={evaluation.week3Event.title}
              narrative={evaluation.week3Event.narrative}
              missingItemTitle={evaluation.week3Event.missingItemTitle}
              isGood={isPass}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 animate-fade-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
            4-Week Story Playback · Week {currentWeek} of 4
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold text-stone-900 mt-1">
            Following Meera&apos;s month in {teamName}&apos;s class
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setElapsedMs(TOTAL_MS)}
          className="text-xs font-medium text-stone-500 hover:text-stone-900 underline underline-offset-4 transition cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* 4-Week Stepper */}
      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center text-xs font-medium">
          {[
            { wk: 1, short: 'Wk 1', full: 'Wk 1 · Start' },
            { wk: 2, short: 'Wk 2', full: 'Wk 2 · Challenge' },
            { wk: 3, short: 'Wk 3', full: 'Wk 3 · Ripple' },
            { wk: 4, short: 'Wk 4', full: 'Wk 4 · Verdict' },
          ].map((step) => (
            <div
              key={step.wk}
              className={`rounded-lg py-2 px-1 border transition-colors ${
                currentWeek === step.wk
                  ? 'bg-[#1E3A2F] border-[#1E3A2F] text-white font-semibold'
                  : currentWeek > step.wk
                    ? 'bg-stone-100 border-stone-200 text-stone-700'
                    : 'bg-[#FAF6EE] border-stone-200 text-stone-400'
              }`}
            >
              <span className="sm:hidden">{step.short}</span>
              <span className="hidden sm:inline">{step.full}</span>
            </div>
          ))}
        </div>
        <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1E3A2F] transition-all duration-100 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Live Meera Mood */}
      <div className="rounded-2xl border border-stone-200 bg-[#FAF6EE] p-4 sm:p-5 flex items-center gap-4 sm:gap-5">
        <MeeraAvatar mood={activeMood} size="md" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-stone-900">
              Meera is {getMoodLabel(activeMood).toLowerCase()}
            </span>
            <span className="font-mono text-sm font-semibold text-stone-800">
              {activeHappiness}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-stone-200/80 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                activeHappiness >= 76
                  ? 'bg-[#1E6B52]'
                  : activeHappiness >= 50
                    ? 'bg-[#C4761A]'
                    : 'bg-[#B93E2C]'
              }`}
              style={{ width: `${activeHappiness}%` }}
            />
          </div>
        </div>
      </div>

      {/* Progressive Story Events */}
      <div className="space-y-3">
        {currentWeek === 1 && (
          <div className="rounded-xl border border-stone-200 bg-[#FAF6EE] p-4 flex items-start gap-3 animate-pop-in">
            <Sun className="w-4 h-4 text-[#C4761A] shrink-0 mt-0.5" />
            <div className="text-sm text-stone-700">
              <p className="font-semibold text-stone-900">
                Week 1: Opening Day
              </p>
              <p className="mt-0.5 leading-relaxed">
                {evaluation.week1Summary}
              </p>
            </div>
          </div>
        )}

        {currentWeek >= 2 && (
          <StoryEventBox
            weekLabel="Week 2"
            title={evaluation.week2Event.title}
            narrative={evaluation.week2Event.narrative}
            missingItemTitle={evaluation.week2Event.missingItemTitle}
            isGood={evaluation.status === 'pass'}
          />
        )}

        {currentWeek >= 3 && (
          <StoryEventBox
            weekLabel="Week 3"
            title={evaluation.week3Event.title}
            narrative={evaluation.week3Event.narrative}
            missingItemTitle={evaluation.week3Event.missingItemTitle}
            isGood={evaluation.status === 'pass'}
          />
        )}
      </div>
    </div>
  );
}

function StoryEventBox({
  weekLabel,
  title,
  narrative,
  missingItemTitle,
  isGood,
}: {
  weekLabel: string;
  title: string;
  narrative: string;
  missingItemTitle?: string;
  isGood: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 animate-pop-in flex flex-col justify-between gap-3 ${
        isGood
          ? 'border-[#B6D8C9] bg-[#F5FAF7]'
          : 'border-stone-200 bg-[#FAF6EE]/75'
      }`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            <span
              className={`w-2 h-2 rounded-full ${
                isGood ? 'bg-[#1E6B52]' : 'bg-[#C85A32]'
              }`}
            />
            {weekLabel}
          </span>
        </div>

        <p className="text-[15px] font-semibold text-stone-900 leading-snug">
          {title}
        </p>
        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
          {narrative}
        </p>
      </div>

      {missingItemTitle && (
        <div className="pt-2.5 border-t border-stone-200/80 flex items-center gap-1.5 text-[11px] text-stone-500">
          <span>Missing:</span>
          <span className="font-medium text-[#9B3020]">
            {missingItemTitle}
          </span>
        </div>
      )}
    </div>
  );
}
