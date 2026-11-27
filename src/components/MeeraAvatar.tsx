'use client';

import type { MeeraMood } from '@/types/game';

interface MeeraAvatarProps {
  mood: MeeraMood;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-12 h-12 sm:w-14 sm:h-14',
  md: 'w-14 h-14 sm:w-20 sm:h-20',
  lg: 'w-24 h-24 sm:w-28 sm:h-28',
};

const BG_TINT: Record<MeeraMood, string> = {
  overwhelmed: '#FDF1EF',
  unsure: '#FEF6E9',
  hopeful: '#F8F5EB',
  happy: '#EFF8F3',
  thriving: '#E5F5EC',
};

export function MeeraAvatar({ mood, size = 'md' }: MeeraAvatarProps) {
  const isSlumped = mood === 'overwhelmed';
  const isThriving = mood === 'thriving';

  return (
    <div
      className={`relative shrink-0 rounded-2xl border border-stone-200/90 overflow-hidden transition-colors duration-300 ${SIZE_CLASSES[size]}`}
      style={{ backgroundColor: BG_TINT[mood] }}
      aria-label={`Meera looks ${mood}`}
    >
      <svg
        viewBox="0 0 120 120"
        className={`w-full h-full transition-transform duration-500 ${
          isSlumped
            ? 'translate-y-1.5 scale-[0.97]'
            : isThriving
              ? '-translate-y-0.5 scale-[1.02]'
              : ''
        }`}
      >
        {/* Subtle sparkles when thriving */}
        {isThriving && (
          <g className="animate-pulse">
            <path
              d="M20 24 L22 18 L24 24 L30 26 L24 28 L22 34 L20 28 L14 26 Z"
              fill="#D9822B"
            />
            <path
              d="M98 22 L99.5 17 L101 22 L106 23.5 L101 25 L99.5 30 L98 25 L93 23.5 Z"
              fill="#1E6B52"
            />
            <circle cx="24" cy="52" r="2.2" fill="#D9822B" />
          </g>
        )}

        {/* Hair back / braids */}
        <path
          d="M32 54 C28 74, 26 90, 32 98 C36 96, 39 84, 40 70 Z"
          fill="#29221E"
        />
        <path
          d="M88 54 C92 74, 94 90, 88 98 C84 96, 81 84, 80 70 Z"
          fill="#29221E"
        />
        {/* Hair ribbons */}
        <circle cx="33" cy="84" r="3.5" fill="#C85A32" />
        <circle cx="87" cy="84" r="3.5" fill="#C85A32" />

        {/* Shoulders & Kurta / School Uniform */}
        <path
          d="M24 120 C26 98, 40 92, 60 92 C80 92, 94 98, 96 120 Z"
          fill={isThriving || mood === 'happy' ? '#1E6B52' : '#2C4C3E'}
        />
        <path d="M50 92 L60 104 L70 92 Z" fill="#FAF6EE" />

        {/* Neck */}
        <rect x="53" y="80" width="14" height="16" rx="6" fill="#D59A6E" />

        {/* Ears */}
        <circle cx="33" cy="60" r="5" fill="#D59A6E" />
        <circle cx="87" cy="60" r="5" fill="#D59A6E" />

        {/* Face */}
        <ellipse cx="60" cy="57" rx="26" ry="28" fill="#DFA67B" />

        {/* Hair top & bangs */}
        <path
          d="M33 54 C33 32, 46 22, 60 22 C74 22, 87 32, 87 54 C84 42, 74 35, 60 36 C46 35, 36 42, 33 54 Z"
          fill="#29221E"
        />
        {/* Center part + subtle bindi */}
        <circle cx="60" cy="43" r="1.4" fill="#9E2E1F" />

        {/* Rosy cheeks */}
        <ellipse
          cx="43"
          cy="64"
          rx="4.5"
          ry="2.5"
          fill="#D97B6C"
          opacity={mood === 'overwhelmed' ? 0.25 : 0.48}
        />
        <ellipse
          cx="77"
          cy="64"
          rx="4.5"
          ry="2.5"
          fill="#D97B6C"
          opacity={mood === 'overwhelmed' ? 0.25 : 0.48}
        />

        {/* Eyebrows */}
        {mood === 'overwhelmed' && (
          <g stroke="#29221E" strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d="M41 49 Q47 47 52 44" />
            <path d="M79 49 Q73 47 68 44" />
          </g>
        )}
        {mood === 'unsure' && (
          <g stroke="#29221E" strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d="M42 47 L52 46" />
            <path d="M68 44 Q74 42 79 45" />
          </g>
        )}
        {(mood === 'hopeful' || mood === 'happy' || mood === 'thriving') && (
          <g stroke="#29221E" strokeWidth="2.3" strokeLinecap="round" fill="none">
            <path d="M42 46 Q47 43 52 46" />
            <path d="M68 46 Q73 43 78 46" />
          </g>
        )}

        {/* Eyes */}
        {mood === 'unsure' ? (
          <g>
            <ellipse cx="47" cy="55" rx="4" ry="2.2" fill="#231D1A" />
            <ellipse cx="73" cy="55" rx="4" ry="2.2" fill="#231D1A" />
          </g>
        ) : mood === 'thriving' ? (
          <g>
            <path
              d="M42 56 Q47 50 52 56"
              stroke="#231D1A"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M68 56 Q73 50 78 56"
              stroke="#231D1A"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        ) : (
          <g>
            <circle cx="47" cy="55" r="3.8" fill="#231D1A" />
            <circle cx="73" cy="55" r="3.8" fill="#231D1A" />
            <circle cx="48.3" cy="53.7" r="1.2" fill="#FFFFFF" />
            <circle cx="74.3" cy="53.7" r="1.2" fill="#FFFFFF" />
          </g>
        )}

        {/* Tear drop on overwhelmed */}
        {mood === 'overwhelmed' && (
          <circle cx="43" cy="60" r="1.7" fill="#60A5FA" opacity="0.85" />
        )}

        {/* Nose */}
        <path
          d="M60 57 Q58.5 61 60.5 62"
          stroke="#B57A52"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />

        {/* Mouth */}
        {mood === 'overwhelmed' && (
          <path
            d="M52 73 Q60 67 68 73"
            stroke="#6E3B2B"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        )}
        {mood === 'unsure' && (
          <path
            d="M53 71 Q60 72 67 70"
            stroke="#6E3B2B"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        )}
        {mood === 'hopeful' && (
          <path
            d="M53 70 Q60 75 67 70"
            stroke="#6E3B2B"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        )}
        {mood === 'happy' && (
          <path
            d="M51 69 Q60 78 69 69 Z"
            fill="#FFFFFF"
            stroke="#6E3B2B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        {mood === 'thriving' && (
          <g>
            <path
              d="M50 68 Q60 80 70 68 Z"
              fill="#FFFFFF"
              stroke="#6E3B2B"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M55 74 Q60 77 65 74" fill="#E07A6B" />
          </g>
        )}
      </svg>
    </div>
  );
}
