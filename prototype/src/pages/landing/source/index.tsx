import React from 'react';
import { Leaf, Sprout } from 'lucide-react';
import { useSessionStore } from '@/stores/sessionStore';

export default function LandingPage() {
  const { hasSavedSession, isFinished, candidatePool, startOver } = useSessionStore();

  const handleStart = () => {
    startOver();
    (window as any).App?.transitionTo('select_fruits');
  };

  const handleResume = () => {
    if (isFinished) {
      (window as any).App?.transitionTo('card');
    } else if (candidatePool.length > 0) {
      (window as any).App?.transitionTo('compare');
    } else {
      (window as any).App?.transitionTo('select_fruits');
    }
  };

  return (
    <div 
      className="min-h-screen bg-[var(--background-app)] flex items-center justify-center relative overflow-hidden"
      style={{
        paddingTop: 'calc(var(--spacing-comfortable) + var(--safe-area-inset-top, 0px))',
        paddingBottom: 'calc(var(--spacing-comfortable) + var(--safe-area-inset-bottom, 0px))',
        paddingLeft: 'calc(var(--spacing-comfortable) + var(--safe-area-inset-left, 0px))',
        paddingRight: 'calc(var(--spacing-comfortable) + var(--safe-area-inset-right, 0px))',
      }}
    >
      {/* Decorative Border */}
      <div 
        className="absolute border-4 border-double border-[var(--border-color)] opacity-60 pointer-events-none rounded-sm"
        style={{
          top: 'calc(var(--spacing-snug) + var(--safe-area-inset-top, 0px))',
          bottom: 'calc(var(--spacing-snug) + var(--safe-area-inset-bottom, 0px))',
          left: 'calc(var(--spacing-snug) + var(--safe-area-inset-left, 0px))',
          right: 'calc(var(--spacing-snug) + var(--safe-area-inset-right, 0px))',
        }}
      />
      
      {/* Corner flourishes */}
      <div 
        className="absolute text-[var(--accent-secondary)] opacity-80 pointer-events-none"
        style={{
          top: 'calc(var(--spacing-base) + var(--safe-area-inset-top, 0px))',
          left: 'calc(var(--spacing-base) + var(--safe-area-inset-left, 0px))',
        }}
      >
        <Leaf size={28} className="rotate-[135deg]" />
      </div>
      <div 
        className="absolute text-[var(--accent-secondary)] opacity-80 pointer-events-none"
        style={{
          top: 'calc(var(--spacing-base) + var(--safe-area-inset-top, 0px))',
          right: 'calc(var(--spacing-base) + var(--safe-area-inset-right, 0px))',
        }}
      >
        <Leaf size={28} className="rotate-[-135deg]" />
      </div>
      <div 
        className="absolute text-[var(--accent-secondary)] opacity-80 pointer-events-none"
        style={{
          bottom: 'calc(var(--spacing-base) + var(--safe-area-inset-bottom, 0px))',
          left: 'calc(var(--spacing-base) + var(--safe-area-inset-left, 0px))',
        }}
      >
        <Leaf size={28} className="rotate-[45deg]" />
      </div>
      <div 
        className="absolute text-[var(--accent-secondary)] opacity-80 pointer-events-none"
        style={{
          bottom: 'calc(var(--spacing-base) + var(--safe-area-inset-bottom, 0px))',
          right: 'calc(var(--spacing-base) + var(--safe-area-inset-right, 0px))',
        }}
      >
        <Leaf size={28} className="rotate-[-45deg]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl px-6 w-full">
        <div className="mb-6 flex justify-center text-[var(--accent-primary)] opacity-90">
          <Sprout size={48} strokeWidth={1.5} />
        </div>
        
        <h1 
          className="text-[var(--text-primary)] mb-4 drop-shadow-sm text-center font-[family-name:var(--font-family-display)] text-[length:calc(var(--font-size-display)*0.8)] sm:text-[length:var(--font-size-display)] font-[number:var(--font-weight-display)] tracking-[var(--letter-spacing-display)] leading-[var(--line-height-display)]"
        >
          FRUIT ATLAS
        </h1>
        
        <h2
          className="text-[var(--accent-secondary)] italic mb-8 font-[family-name:var(--font-family-h2)] text-[length:var(--font-size-h2)] font-[number:var(--font-weight-h2)] tracking-[var(--letter-spacing-h2)] leading-[var(--line-height-h2)]"
        >
          寻找你的本命水果
        </h2>
        
        <p 
          className="text-[var(--text-primary)] mb-12 max-w-sm mx-auto opacity-90 font-[family-name:var(--font-family-body-lg)] text-[length:var(--font-size-body-lg)] font-[number:var(--font-weight-body-lg)] tracking-[var(--letter-spacing-body-lg)] leading-[var(--line-height-body-lg)]"
        >
          A playful botanical journey to discover your true fruit personality through the art of choice.
        </p>

        <div className="flex flex-col items-center gap-4 w-full sm:max-w-xs">
          <button 
            onClick={handleStart}
            className="w-full bg-[var(--accent-primary)] text-[var(--text-inverse)] py-4 px-8 rounded-full hover:bg-[var(--accent-primary)]/90 transition-all shadow-md active:scale-95 flex items-center justify-center font-[family-name:var(--font-family-button)] text-[length:var(--font-size-button)] font-[number:var(--font-weight-button)] tracking-[var(--letter-spacing-button)] leading-[var(--line-height-button)] cursor-pointer"
          >
            Begin Your Journey
          </button>

          {hasSavedSession && (
            <div className="w-full mt-2 bg-[var(--background-surface)] border border-[var(--border-color)] rounded-xl p-4 flex flex-col items-center gap-3 shadow-sm">
              <span 
                className="text-[var(--text-secondary)] opacity-90 font-[family-name:var(--font-family-caption)] text-[length:var(--font-size-caption)] font-[number:var(--font-weight-caption)]"
              >
                You have a journey in progress
              </span>
              <button 
                onClick={handleResume}
                className="w-full bg-transparent text-[var(--accent-primary)] py-2 px-6 rounded-full border border-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--text-inverse)] transition-all active:scale-95 flex items-center justify-center font-[family-name:var(--font-family-button)] text-base font-[number:var(--font-weight-button)] tracking-[var(--letter-spacing-button)] cursor-pointer"
              >
                Resume Journey
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
