import React from 'react';
import { Leaf } from 'lucide-react';

export interface BotanicalFruitFrameProps {
  emoji: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'oval';
  highlighted?: boolean;
  showFlourishes?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function BotanicalFruitFrame({
  emoji,
  size = 'md',
  shape = 'circle',
  highlighted = false,
  showFlourishes = true,
  className = '',
  ariaLabel,
}: BotanicalFruitFrameProps) {
  const sizeClasses = {
    sm: shape === 'oval' ? 'w-16 h-20 text-3xl' : 'w-16 h-16 text-3xl',
    md: shape === 'oval' ? 'w-24 h-28 text-5xl' : 'w-24 h-24 text-5xl',
    lg: shape === 'oval' ? 'w-40 h-48 text-7xl' : 'w-40 h-40 text-7xl',
    xl: shape === 'oval' ? 'w-56 h-64 text-[8rem]' : 'w-56 h-56 text-[8rem]',
  };

  const leafSize = size === 'sm' ? 12 : size === 'md' ? 16 : 24;
  const radiusClass = shape === 'oval' ? 'rounded-[48%]' : 'rounded-full';

  return (
    <div
      role="img"
      aria-label={ariaLabel || emoji}
      className={`relative flex items-center justify-center bg-[var(--background-surface)] transition-all duration-400 ease-out select-none ${radiusClass} ${sizeClasses[size]} ${
        highlighted
          ? 'border-2 border-[var(--accent-tertiary)] shadow-md ring-2 ring-[var(--accent-tertiary)]/30'
          : 'border-2 border-[var(--border-color)] shadow-sm'
      } ${className}`}
    >
      {/* Inner antique ring */}
      <div
        className={`absolute inset-[8%] ${radiusClass} border border-[var(--border-color)] opacity-40 border-dashed pointer-events-none`}
      />

      {/* Decorative leaf flourishes */}
      {showFlourishes && (
        <>
          <div
            className={`absolute -top-2 text-[var(--accent-secondary)] opacity-80 rotate-[135deg] pointer-events-none transition-transform duration-400 ${
              highlighted ? 'text-[var(--accent-tertiary)] opacity-95 scale-110' : ''
            }`}
          >
            <Leaf size={leafSize} />
          </div>
          <div
            className={`absolute -bottom-2 text-[var(--accent-secondary)] opacity-80 -rotate-[45deg] pointer-events-none transition-transform duration-400 ${
              highlighted ? 'text-[var(--accent-tertiary)] opacity-95 scale-110' : ''
            }`}
          >
            <Leaf size={leafSize} />
          </div>
        </>
      )}

      {/* Fruit Emoji */}
      <span className="relative z-10 leading-none filter drop-shadow-sm transition-transform duration-400 ease-out hover:scale-110">
        {emoji}
      </span>
    </div>
  );
}
