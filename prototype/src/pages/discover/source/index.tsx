import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Dna, 
  Utensils, 
  Feather, 
  Palette, 
  Compass, 
  Sparkles,
  Leaf,
  ChevronRight,
  CheckCircle2,
  type LucideIcon
} from 'lucide-react';
import { useSessionStore } from '@/stores/sessionStore';
import { fruitMap } from '@/stores/fruitsData';

interface StrategyItem {
  id: string;
  name: string;
  weight: string;
  description: string;
  icon: LucideIcon;
}

const STRATEGIES: StrategyItem[] = [
  {
    id: 'similarity',
    name: 'Similarity',
    weight: '25%',
    description: 'Analyzing taxonomic family, genus relations & botanical kinship',
    icon: Dna,
  },
  {
    id: 'flavor',
    name: 'Flavor Profile',
    weight: '20%',
    description: 'Harmonizing sweetness, tartness, acidity & aromatic notes',
    icon: Utensils,
  },
  {
    id: 'texture',
    name: 'Texture Affinity',
    weight: '15%',
    description: 'Evaluating crispness, juiciness, density & mouthfeel contrasts',
    icon: Feather,
  },
  {
    id: 'visual',
    name: 'Visual Harmony',
    weight: '10%',
    description: 'Balancing botanical colors, contours & visual aesthetics',
    icon: Palette,
  },
  {
    id: 'context',
    name: 'Season & Context',
    weight: '10%',
    description: 'Mapping seasonal rhythms, terroir & culinary traditions',
    icon: Compass,
  },
  {
    id: 'serendipity',
    name: 'Serendipity',
    weight: '20%',
    description: 'Uncovering rare exotic varieties & unexpected delight pairings',
    icon: Sparkles,
  },
];

export function Discover() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  const candidatePool = useSessionStore((state) => state.candidatePool);
  const selectedFruits = useSessionStore((state) => state.selectedFruits);
  const confirmSelection = useSessionStore((state) => state.confirmSelection);
  const setSavedStep = useSessionStore((state) => state.setSavedStep);
  const getDiscoveryBreakdown = useSessionStore((state) => state.getDiscoveryBreakdown);

  // Fallback candidate pool initialization if entered directly without seed
  useEffect(() => {
    setSavedStep('discover');
    if (candidatePool.length < 2) {
      if (selectedFruits.length !== 4) {
        // Fallback default 4 seed fruits
        const fallbackSeeds = ['apple', 'mango', 'strawberry', 'lemon'];
        const store = useSessionStore.getState();
        fallbackSeeds.forEach((id) => {
          if (!store.selectedFruits.includes(id)) {
            store.toggleFruit(id);
          }
        });
      }
      // Trigger candidate pool generation
      confirmSelection();
    }
  }, [candidatePool.length, selectedFruits.length, confirmSelection, setSavedStep]);

  // Handle animation cycle across the 6 discovery strategies (~500ms per step, ~3s total)
  useEffect(() => {
    if (currentIndex < STRATEGIES.length) {
      const stepTimer = setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
      }, 500); // 6 * 500 = 3000ms
      return () => clearTimeout(stepTimer);
    } else {
      setIsCompleted(true);
      // Auto-advance after animation finishes with brief pause
      const navTimer = setTimeout(() => {
        handleNavigateToCompare();
      }, 600);
      return () => clearTimeout(navTimer);
    }
  }, [currentIndex]);

  const handleNavigateToCompare = () => {
    if (typeof window !== 'undefined' && (window as any).App) {
      (window as any).App.transitionTo('compare');
    }
  };

  const breakdowns = useMemo(() => {
    try {
      return getDiscoveryBreakdown();
    } catch {
      return [];
    }
  }, [getDiscoveryBreakdown, candidatePool]);

  const activeStrategy = currentIndex < STRATEGIES.length ? STRATEGIES[currentIndex] : STRATEGIES[STRATEGIES.length - 1];

  return (
    <div 
      className="min-h-screen bg-[var(--background-app)] flex flex-col items-center justify-between relative overflow-hidden select-none"
      style={{
        paddingTop: 'calc(var(--spacing-comfortable) + var(--safe-area-inset-top))',
        paddingBottom: 'calc(var(--spacing-comfortable) + var(--safe-area-inset-bottom))',
        paddingLeft: 'calc(var(--spacing-snug) + var(--safe-area-inset-left))',
        paddingRight: 'calc(var(--spacing-snug) + var(--safe-area-inset-right))',
      }}
    >
      {/* Decorative Vintage Double Border Background */}
      <div className="absolute inset-4 sm:inset-6 border border-[var(--border-color)]/30 rounded-2xl pointer-events-none" />
      <div className="absolute inset-5 sm:inset-7 border border-[var(--border-color)]/20 rounded-xl pointer-events-none" />

      {/* Botanical Corner Flourishes */}
      <div className="absolute top-6 left-6 text-[var(--border-color)] opacity-40 pointer-events-none">
        <Leaf className="w-12 h-12 sm:w-16 sm:h-16 -scale-x-100" strokeWidth={1} />
      </div>
      <div className="absolute top-6 right-6 text-[var(--border-color)] opacity-40 pointer-events-none">
        <Leaf className="w-12 h-12 sm:w-16 sm:h-16" strokeWidth={1} />
      </div>
      <div className="absolute bottom-6 left-6 text-[var(--border-color)] opacity-40 rotate-180 -scale-x-100 pointer-events-none">
        <Leaf className="w-12 h-12 sm:w-16 sm:h-16" strokeWidth={1} />
      </div>
      <div className="absolute bottom-6 right-6 text-[var(--border-color)] opacity-40 rotate-180 pointer-events-none">
        <Leaf className="w-12 h-12 sm:w-16 sm:h-16" strokeWidth={1} />
      </div>

      {/* Top Header / Context */}
      <header className="relative z-10 text-center pt-2 sm:pt-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--background-surface)] border border-[var(--border-color)]/50 shadow-xs mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
          <span 
            className="font-[family-name:var(--font-family-caption)] text-[length:var(--font-size-caption)] uppercase tracking-widest text-[var(--accent-secondary)]"
          >
            Botanical Exploration Engine
          </span>
        </div>
        <h1 
          className="font-[family-name:var(--font-family-h2)] text-[length:var(--font-size-h2)] font-[number:var(--font-weight-h2)] leading-[var(--line-height-h2)] text-[var(--text-primary)] m-0"
        >
          Mapping Candidate Universe
        </h1>
        <p 
          className="font-[family-name:var(--font-family-body)] text-[length:var(--font-size-body)] font-[number:var(--font-weight-body)] leading-[var(--line-height-body)] text-[var(--text-secondary)] mt-1 mb-0 max-w-md mx-auto"
        >
          Synthesizing 6 multi-dimensional association strategies to form your 20-fruit pairwise candidate arena
        </p>
      </header>

      {/* Center Interactive Content Area */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-xl my-4 sm:my-6">
        
        {/* Centered Botanical Motif */}
        <div className="relative mb-8 sm:mb-10 flex items-center justify-center">
          {/* Outer rotating dashed ring */}
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            className="w-48 h-48 sm:w-56 sm:h-56 rounded-full border-2 border-[var(--border-color)]/50 border-dashed absolute"
          />
          {/* Inner counter-rotating ring */}
          <motion.div 
            animate={{ rotate: -360 }}
            transition={{ duration: 32, repeat: Infinity, ease: 'linear' }}
            className="w-40 h-40 sm:w-48 sm:h-48 rounded-full border border-[var(--accent-secondary)]/35 absolute"
          />
          
          {/* Orbiting strategy markers */}
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            className="w-56 h-56 sm:w-64 sm:h-64 absolute pointer-events-none"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[var(--background-surface)] border border-[var(--accent-primary)] shadow-xs flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[var(--background-surface)] border border-[var(--accent-secondary)] shadow-xs" />
          </motion.div>

          {/* Central Emblem Core */}
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[var(--background-surface)] border-2 border-[var(--border-color)] shadow-md flex flex-col items-center justify-center z-10 relative">
            <div className="relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStrategy.id}
                  initial={{ scale: 0.6, opacity: 0, rotate: -20 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.6, opacity: 0, rotate: 20 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="flex items-center justify-center text-[var(--accent-primary)]"
                >
                  {React.createElement(activeStrategy.icon, {
                    size: 38,
                    strokeWidth: 1.5,
                    className: 'text-[var(--accent-primary)] drop-shadow-xs',
                  })}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Vintage leaf accents */}
            <div className="absolute -top-3 text-[var(--accent-secondary)] opacity-85 rotate-[135deg] pointer-events-none">
              <Leaf size={16} />
            </div>
            <div className="absolute -bottom-3 text-[var(--accent-secondary)] opacity-85 -rotate-[45deg] pointer-events-none">
              <Leaf size={16} />
            </div>
          </div>
        </div>

        {/* Dynamic Strategy Cycling Presentation */}
        <div className="w-full text-center min-h-[96px] sm:min-h-[104px] flex items-center justify-center relative px-4">
          <AnimatePresence mode="wait">
            {!isCompleted ? (
              <motion.div
                key={activeStrategy.id}
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 1.02 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                className="flex flex-col items-center gap-1.5 w-full"
              >
                <div className="inline-flex items-center gap-2">
                  <h2 
                    className="font-[family-name:var(--font-family-h3)] text-[length:var(--font-size-h3)] font-[number:var(--font-weight-h3)] leading-[var(--line-height-h3)] m-0 text-[var(--accent-primary)]"
                  >
                    {activeStrategy.name}
                  </h2>
                  <span className="font-[family-name:var(--font-family-caption)] text-[length:var(--font-size-caption)] px-2 py-0.5 rounded-full bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] border border-[var(--accent-primary)]/20 font-medium">
                    Weight {activeStrategy.weight}
                  </span>
                </div>
                <p 
                  className="font-[family-name:var(--font-family-body)] text-[length:var(--font-size-body)] font-[number:var(--font-weight-body)] leading-[var(--line-height-body)] m-0 text-[var(--text-primary)]/80 max-w-md italic"
                >
                  {activeStrategy.description}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="completed"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col items-center gap-1.5"
              >
                <div className="inline-flex items-center gap-2 text-[var(--accent-primary)]">
                  <CheckCircle2 size={24} className="text-[var(--accent-secondary)]" />
                  <h2 
                    className="font-[family-name:var(--font-family-h3)] text-[length:var(--font-size-h3)] font-[number:var(--font-weight-h3)] leading-[var(--line-height-h3)] m-0 text-[var(--accent-primary)]"
                  >
                    Candidate Arena Ready
                  </h2>
                </div>
                <p 
                  className="font-[family-name:var(--font-family-body)] text-[length:var(--font-size-body)] font-[number:var(--font-weight-body)] leading-[var(--line-height-body)] m-0 text-[var(--text-secondary)]"
                >
                  20 curated botanical candidates generated. Entering pairwise preference learning.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Candidate Pool Discovery Sources Breakdown Summary */}
        <div className="w-full mt-6 bg-[var(--background-surface)]/80 border border-[var(--border-color)]/50 rounded-xl p-4 sm:p-5 shadow-xs backdrop-blur-sm">
          <div className="flex items-center justify-between pb-2 mb-3 border-b border-[var(--border-color)]/25">
            <span 
              className="font-[family-name:var(--font-family-button)] text-[length:var(--font-size-caption)] font-semibold tracking-wider text-[var(--accent-primary)] uppercase"
            >
              Candidate Pool Composition
            </span>
            <span className="font-[family-name:var(--font-family-body)] text-[length:var(--font-size-caption)] text-[var(--text-secondary)]">
              {candidatePool.length || 20} Botanical Candidates
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
            {STRATEGIES.map((strat, idx) => {
              const isPassed = idx <= currentIndex;
              const breakdownItem = breakdowns.find(
                (b) => b.strategy.toLowerCase().includes(strat.id) || b.strategy.toLowerCase() === strat.name.toLowerCase()
              );
              const count = breakdownItem ? breakdownItem.count : (strat.id === 'similarity' ? 4 : strat.id === 'flavor' || strat.id === 'texture' ? 3 : 2);
              
              return (
                <div 
                  key={strat.id}
                  className={`flex items-center justify-between p-2 rounded-lg border text-[length:var(--font-size-caption)] transition-all duration-300 font-[family-name:var(--font-family-body)] ${
                    idx === currentIndex
                      ? 'bg-[var(--accent-primary)]/10 border-[var(--accent-primary)] font-medium text-[var(--accent-primary)] shadow-xs'
                      : isPassed
                        ? 'bg-[var(--background-surface)] border-[var(--border-color)]/40 text-[var(--text-primary)]'
                        : 'bg-[var(--background-app)]/40 border-dashed border-[var(--border-color)]/30 text-[var(--text-primary)]/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-current opacity-70" />
                    <span className="truncate">{strat.name}</span>
                  </div>
                  <span className="shrink-0 font-semibold ml-1.5 opacity-80">
                    {strat.weight} ({count})
                  </span>
                </div>
              );
            })}
          </div>

          {/* Seed Fruit Highlights */}
          {selectedFruits.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-[var(--border-color)]/20 flex flex-wrap items-center justify-between gap-2 text-[length:var(--font-size-caption)]">
              <span className="text-[var(--text-secondary)] font-medium font-[family-name:var(--font-family-caption)]">
                Anchor Seeds:
              </span>
              <div className="flex items-center gap-2">
                {selectedFruits.map((id) => {
                  const fruit = fruitMap[id];
                  if (!fruit) return null;
                  return (
                    <span 
                      key={id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--background-app)] border border-[var(--border-color)]/40 text-[var(--text-primary)] text-xs font-[family-name:var(--font-family-body)]"
                      title={fruit.name}
                    >
                      <span>{fruit.emoji}</span>
                      <span className="hidden sm:inline">{fruit.name}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

      </main>

      {/* Bottom Progress Controls & Direct Advance */}
      <footer className="relative z-10 w-full max-w-md flex flex-col items-center gap-4 pb-2">
        {/* Progress Dots Indicator */}
        <div 
          className="flex items-center gap-2.5 sm:gap-3"
          role="progressbar"
          aria-valuenow={Math.min(currentIndex + 1, STRATEGIES.length)}
          aria-valuemin={1}
          aria-valuemax={STRATEGIES.length}
          aria-label="Discovery Strategies Progress"
        >
          {STRATEGIES.map((_, idx) => (
            <div 
              key={idx} 
              className={`rounded-full transition-all duration-400 ${
                idx === currentIndex 
                  ? 'w-7 h-2 bg-[var(--accent-primary)] rounded-full shadow-xs' 
                  : idx < currentIndex 
                    ? 'w-2.5 h-2.5 bg-[var(--accent-secondary)] opacity-85' 
                    : 'w-2 h-2 bg-[var(--border-color)] opacity-35'
              }`}
            />
          ))}
        </div>

        {/* Immediate Proceed / Skip Button */}
        <button
          type="button"
          onClick={handleNavigateToCompare}
          className="inline-flex items-center gap-1.5 text-[length:var(--font-size-caption)] text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] px-4 py-2 rounded-lg border border-[var(--border-color)]/40 hover:border-[var(--accent-primary)]/50 bg-[var(--background-surface)]/60 hover:bg-[var(--background-surface)] transition-colors cursor-pointer shadow-2xs font-[family-name:var(--font-family-button)] font-medium"
        >
          <span>Begin Comparisons Now</span>
          <ChevronRight size={14} />
        </button>
      </footer>
    </div>
  );
}

export default Discover;