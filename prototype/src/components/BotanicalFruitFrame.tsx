import React from 'react';

export interface BotanicalFruitFrameProps {
  emoji: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'oval';
  highlighted?: boolean;
  showFlourishes?: boolean;
  className?: string;
  ariaLabel?: string;
  plateNo?: string;
  caption?: string;
}

export function BotanicalFruitFrame({
  emoji,
  size = 'md',
  shape = 'circle',
  highlighted = false,
  showFlourishes = true,
  className = '',
  ariaLabel,
  plateNo,
  caption,
}: BotanicalFruitFrameProps) {
  const sizeClasses = {
    sm: shape === 'oval' ? 'w-16 h-20 text-3xl' : 'w-16 h-16 text-3xl',
    md: shape === 'oval' ? 'w-24 h-28 text-5xl' : 'w-24 h-24 text-5xl',
    lg: shape === 'oval' ? 'w-40 h-48 text-7xl' : 'w-40 h-40 text-7xl',
    xl: shape === 'oval' ? 'w-56 h-64 text-[8rem]' : 'w-56 h-56 text-[8rem]',
  };

  const radiusClass = shape === 'oval' ? 'rounded-[48%]' : 'rounded-full';

  return (
    <div
      role="img"
      aria-label={ariaLabel || emoji}
      className={`relative flex items-center justify-center bg-[var(--background-surface)] transition-all duration-400 ease-out select-none ${radiusClass} ${sizeClasses[size]} ${
        highlighted
          ? 'border-2 border-[var(--accent-tertiary)] shadow-md'
          : 'border-2 border-[var(--border-color)] shadow-sm'
      } ${className}`}
    >
      {/* Crosshairs - top, bottom, left, right (30% each side, 40% open center) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-[30%] bg-[var(--border-color)] opacity-25 pointer-events-none" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1px] h-[30%] bg-[var(--border-color)] opacity-25 pointer-events-none" />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 h-[1px] w-[30%] bg-[var(--border-color)] opacity-25 pointer-events-none" />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 h-[1px] w-[30%] bg-[var(--border-color)] opacity-25 pointer-events-none" />
      
      {/* Specimen Stand */}
      <div className="absolute bottom-[15%] left-1/2 -translate-x-1/2 w-[35%] h-[1px] bg-[var(--border-color)] opacity-40 pointer-events-none" />

      {/* Plate No */}
      {plateNo && (
        <div className="absolute -top-4 -left-2 text-[10px] uppercase font-[family-name:var(--font-family-caption)] text-[var(--text-secondary)] whitespace-nowrap pointer-events-none">
          {plateNo}
        </div>
      )}

      {/* Caption */}
      {caption && (
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs italic font-[family-name:var(--font-family-caption)] text-[var(--text-secondary)] whitespace-nowrap pointer-events-none">
          {caption}
        </div>
      )}

      {/* Highlighted SEED stamp */}
      {highlighted && (
        <div className="absolute -top-1 -right-3 rotate-[12deg] text-[var(--accent-tertiary)] text-[9px] font-bold border border-[var(--accent-tertiary)] rounded-sm px-1 py-[2px] bg-[var(--background-surface)] shadow-sm z-20 pointer-events-none leading-none tracking-wider">
          ✓ SEED
        </div>
      )}

      {/* Fruit Emoji */}
      <span 
        className="relative z-10 leading-none transition-transform duration-400 ease-out hover:scale-110"
        style={{
          filter: 'saturate(0.82) sepia(0.12) contrast(1.05) drop-shadow(2px 2px 2px color-mix(in srgb, var(--text-primary) 18%, transparent))'
        }}
      >
        {emoji}
      </span>
    </div>
  );
}
