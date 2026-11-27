'use client';

interface HealthMetersProps {
  clarity: number;
  growth: number;
  joy: number;
  compact?: boolean;
  subtitles?: {
    clarity?: string;
    growth?: string;
    joy?: string;
  };
}

function getBarColor(value: number): string {
  if (value >= 80) return 'bg-[#1E6B52]';
  if (value >= 50) return 'bg-[#C4761A]';
  return 'bg-[#B93E2C]';
}

function getValueColor(value: number): string {
  if (value >= 80) return 'text-[#185843]';
  if (value >= 50) return 'text-[#965810]';
  return 'text-[#9B3020]';
}

function getMoodWord(value: number): string {
  if (value >= 80) return 'Thriving';
  if (value >= 50) return 'Strained';
  return 'Critical';
}

export function HealthMeters({
  clarity,
  growth,
  joy,
  compact = false,
  subtitles,
}: HealthMetersProps) {
  const meters = [
    {
      key: 'clarity' as const,
      label: 'Clarity',
      hint: subtitles?.clarity ?? 'Reading & materials',
      value: clarity,
    },
    {
      key: 'growth' as const,
      label: 'Growth',
      hint: subtitles?.growth ?? 'Skill progression',
      value: growth,
    },
    {
      key: 'joy' as const,
      label: 'Joy',
      hint: subtitles?.joy ?? 'Attendance & curiosity',
      value: joy,
    },
  ];

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {meters.map((meter) => {
        const clamped = Math.max(0, Math.min(100, Math.round(meter.value)));

        return (
          <div key={meter.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-stone-900 font-semibold ${
                    compact ? 'text-xs' : 'text-sm'
                  }`}
                >
                  {meter.label}
                </span>
                {!compact && (
                  <span className="text-xs text-stone-400">{meter.hint}</span>
                )}
              </div>

              <div className="flex items-baseline gap-2">
                {!compact && (
                  <span
                    className={`text-[11px] font-medium ${getValueColor(
                      clamped
                    )}`}
                  >
                    {getMoodWord(clamped)}
                  </span>
                )}
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    compact ? 'text-xs' : 'text-sm'
                  } ${getValueColor(clamped)}`}
                >
                  {clamped}%
                </span>
              </div>
            </div>

            <div
              className={`w-full rounded-full overflow-hidden bg-stone-200/75 ${
                compact ? 'h-2' : 'h-2.5'
              }`}
              role="progressbar"
              aria-label={meter.label}
              aria-valuenow={clamped}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${getBarColor(
                  clamped
                )}`}
                style={{ width: `${clamped}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
