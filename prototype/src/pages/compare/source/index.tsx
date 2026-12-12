import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Leaf, 
  Sparkles, 
  RotateCcw, 
  Heart, 
  ArrowRight, 
  Ban, 
  Check, 
  Award, 
  AlertCircle, 
  TrendingUp
} from 'lucide-react';
import { useSessionStore, ComparisonChoice, FruitStats, ComparisonRecord } from '@/stores/sessionStore';
import { fruitsData, Fruit, fruitMap } from '@/stores/fruitsData';
import { BotanicalFruitFrame } from '@/components';
import { getFruitCommunityNote, getFruitZhihuPortrait, getZhihuPortraitLabel } from '@/stores/zhihuInsights';

const CONTEXT_MESSAGES = [
  'Exploring your flavor intuitions and texture affinities...',
  'Balancing crisp profiles with mellow and sweet notes...',
  'Comparing exotic varietals against classic botanical staples...',
  'Refining your fruit archetype and palate dimensions...',
  'Evaluating sensory depth across aroma, mouthfeel, and acidity...',
  'Determining your definitive botanical sovereign...',
];

function getContextualMessage(round: number): string {
  if (round <= 3) return CONTEXT_MESSAGES[0];
  if (round <= 6) return CONTEXT_MESSAGES[1];
  if (round <= 10) return CONTEXT_MESSAGES[2];
  if (round <= 14) return CONTEXT_MESSAGES[3];
  if (round <= 18) return CONTEXT_MESSAGES[4];
  return CONTEXT_MESSAGES[5];
}

interface FruitPanelProps {
  fruit?: Fruit;
  label: 'A' | 'B';
  keyShortcut: string;
  onChoose: () => void;
  isSelected?: boolean;
  disabled?: boolean;
}

const FruitPanel: React.FC<FruitPanelProps> = ({ 
  fruit, 
  label, 
  keyShortcut,
  onChoose, 
  isSelected = false, 
  disabled = false 
}) => {
  if (!fruit) return null;

  const communityNote = getFruitCommunityNote(fruit.id);
  const zhihuPortrait = getFruitZhihuPortrait(fruit.id);

  return (
    <div 
      onClick={!disabled ? onChoose : undefined}
      className={`flex-1 flex flex-col bg-[var(--background-surface)] border-2 ${
        isSelected 
          ? 'border-[var(--accent-tertiary)] ring-4 ring-[var(--accent-tertiary)]/20 shadow-lg scale-[1.01]' 
          : 'border-[var(--border-color)] hover:border-[var(--accent-secondary)]'
      } rounded-2xl p-5 sm:p-7 items-center text-center relative overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer group select-none`}
    >
      {/* Vintage corner flourishes */}
      <div className="absolute top-2.5 left-2.5 w-5 h-5 border-t border-l border-[var(--border-color)] opacity-60 rounded-tl-sm pointer-events-none" />
      <div className="absolute top-2.5 right-2.5 w-5 h-5 border-t border-r border-[var(--border-color)] opacity-60 rounded-tr-sm pointer-events-none" />
      <div className="absolute bottom-2.5 left-2.5 w-5 h-5 border-b border-l border-[var(--border-color)] opacity-60 rounded-bl-sm pointer-events-none" />
      <div className="absolute bottom-2.5 right-2.5 w-5 h-5 border-b border-r border-[var(--border-color)] opacity-60 rounded-br-sm pointer-events-none" />

      {/* Choice label badge with key hint */}
      <div className="flex items-center gap-1.5 mb-2">
        <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full border font-[family-name:var(--font-family-display)] font-bold text-base shadow-xs transition-colors ${
          isSelected 
            ? 'bg-[var(--accent-tertiary)] text-[var(--text-inverse)] border-[var(--accent-tertiary)]' 
            : 'bg-[var(--background-app)] border-[var(--border-color)]/70 text-[var(--accent-primary)] group-hover:bg-[var(--accent-primary)] group-hover:text-[var(--text-inverse)]'
        }`}>
          {label}
        </div>
        <span className="hidden sm:inline text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-[var(--border-color)]/40 text-[var(--text-secondary)] opacity-75">
          Key: {keyShortcut}
        </span>
      </div>

      {/* Botanical Fruit Frame */}
      <div className="mb-4 mt-1 transition-transform duration-300 group-hover:scale-105">
        <BotanicalFruitFrame 
          emoji={fruit.emoji} 
          size="lg" 
          highlighted={isSelected}
          ariaLabel={fruit.name}
        />
      </div>
      
      {/* Category Ribbon */}
      <span className="text-[11px] sm:text-xs uppercase tracking-widest text-[var(--accent-secondary)] font-[family-name:var(--font-family-body)] mb-1 font-medium">
        {fruit.category} Family • {fruit.season}
      </span>

      {/* Bilingual Fruit Name */}
      <h2 className="font-[family-name:var(--font-family-display)] text-xl sm:text-2xl font-[number:var(--font-weight-h2)] leading-tight mb-1 text-[var(--accent-primary)] tracking-wide">
        {fruit.name} <span className="font-serif text-lg sm:text-xl font-normal text-[var(--text-primary)]">({fruit.nameZh})</span>
      </h2>

      {/* Chinese Personality Title */}
      <span className="font-serif text-xs sm:text-sm font-semibold text-[var(--accent-tertiary)] tracking-wide mb-2">
        【 {fruit.personalityTitleZh} 】
      </span>
      
      {/* Flavor & Texture Descriptors */}
      <div className="flex flex-wrap justify-center items-center gap-1.5 mb-3 text-xs text-[var(--accent-secondary)] font-[family-name:var(--font-family-body)]">
        {fruit.flavorTags.slice(0, 2).map((tag) => (
          <span key={`flavor-${tag}`} className="bg-[var(--background-app)] px-2.5 py-0.5 rounded-full border border-[var(--border-color)]/40 font-medium">
            {tag}
          </span>
        ))}
        {fruit.textureTags.slice(0, 1).map((tag) => (
          <span key={`texture-${tag}`} className="bg-[var(--background-app)] px-2.5 py-0.5 rounded-full border border-[var(--border-color)]/40 font-medium">
            {tag}
          </span>
        ))}
      </div>
      
      {/* Literary Character Note */}
      <p className="text-[var(--text-primary)] text-xs sm:text-sm font-[family-name:var(--font-family-body)] leading-relaxed mb-3 max-w-[280px] line-clamp-3">
        {fruit.personalityDescriptionZh || fruit.personalityDescription}
      </p>

      {communityNote && (
        <p className="text-[11px] text-[var(--accent-secondary)]/90 font-[family-name:var(--font-family-body)] leading-relaxed mb-2 max-w-[280px] italic line-clamp-2">
          口味印象：{communityNote}
        </p>
      )}

      {zhihuPortrait && (
        <p className="text-[11px] text-[var(--accent-primary)]/90 font-[family-name:var(--font-family-body)] leading-relaxed mb-4 max-w-[280px] line-clamp-3">
          <span className="font-semibold">{getZhihuPortraitLabel(zhihuPortrait.basis)}</span>
          {zhihuPortrait.text}
        </p>
      )}

      {/* Primary CTA Button */}
      <div className="mt-auto w-full pt-1">
        <button 
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onChoose();
          }}
          className={`w-full py-3 px-4 rounded-full font-[family-name:var(--font-family-button)] text-sm sm:text-base font-semibold tracking-wide transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40 cursor-pointer flex items-center justify-center gap-2 ${
            isSelected
              ? 'bg-[var(--accent-tertiary)] text-[var(--text-inverse)] shadow-md'
              : 'bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-secondary)] active:scale-[0.98]'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          {isSelected && <Check size={16} />}
          <span>Choose {label}: {fruit.nameZh || fruit.name}</span>
        </button>
      </div>
    </div>
  );
};

export default function ComparePage() {
  const { 
    currentPair, 
    validComparisonsCount, 
    isFinished, 
    provisionalResult,
    fruitStats,
    candidatePool, 
    selectedFruits,
    seenPairs,
    comparisons,
    winningFruit,
    setStep,
  } = useSessionStore();

  const [lastAction, setLastAction] = useState<string | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // 1. Session Isolation & Independent Test Guarantee
  // Ensures every round is fresh without interference from a stale cached session
  useEffect(() => {
    const store = useSessionStore.getState();

    // Check if store was left in isFinished from a prior completed session:
    // If user enters ComparePage with validComparisonsCount === 0 or < 12, it must be cleared!
    if (store.isFinished && store.validComparisonsCount < 12) {
      useSessionStore.setState({
        isFinished: false,
        winningFruit: null,
        currentPair: null,
        validComparisonsCount: 0,
        comparisons: [],
        seenPairs: [],
      });
    }

    // Verify selected 4 seeds
    let seeds = useSessionStore.getState().selectedFruits;

    // Only use fallback seeds when there is genuinely no selection at all
    if (!seeds || seeds.length !== 4) {
      seeds = ['mango', 'strawberry', 'lemon', 'peach'];
      useSessionStore.setState({ selectedFruits: seeds });
    }

    // Ensure candidatePool exists and includes the chosen seeds
    const live = useSessionStore.getState();
    const poolHasSeeds =
      live.candidatePool &&
      live.candidatePool.length >= 2 &&
      seeds.every((s) => live.candidatePool.includes(s));

    if (!poolHasSeeds) {
      live.confirmSelection();
    } else if (!live.currentPair) {
      live.nextRound();
    }

    setIsInitialized(true);
  }, []);

  // 2. Navigation to reveal when comparison is legitimately completed (at least 12 valid rounds)
  useEffect(() => {
    if (isFinished && validComparisonsCount >= 12) {
      setStep('reveal');
    }
  }, [isFinished, validComparisonsCount, setStep]);

  // Derived Fruit Objects
  const fruitA = useMemo(() => {
    if (!currentPair) return null;
    return fruitMap[currentPair[0]] || fruitsData.find(f => f.id === currentPair[0]) || null;
  }, [currentPair]);

  const fruitB = useMemo(() => {
    if (!currentPair) return null;
    return fruitMap[currentPair[1]] || fruitsData.find(f => f.id === currentPair[1]) || null;
  }, [currentPair]);

  // Top candidates scoreboard calculation:
  // Strictly ranks fruits based on user's actual choices in current session
  const top3 = useMemo(() => {
    if (!candidatePool || candidatePool.length === 0) return [];

    const list = candidatePool
      .map(id => ({
        fruit: fruitMap[id] || fruitsData.find(f => f.id === id),
        stats: fruitStats[id] || { id, rating: 1000, uncertainty: 350, wins: 0, losses: 0, ties: 0, neitherCount: 0, comparisons: 0, skippedCount: 0, discoverySource: '' }
      }))
      .filter((item): item is { fruit: Fruit; stats: FruitStats } => Boolean(item.fruit));

    // Sort by:
    // 1. rating
    // 2. wins
    // 3. initial seed priority when ratings are tied
    return list
      .sort((a, b) => {
        if (b.stats.rating !== a.stats.rating) {
          return b.stats.rating - a.stats.rating;
        }
        if (b.stats.wins !== a.stats.wins) {
          return b.stats.wins - a.stats.wins;
        }
        const aIsSeed = selectedFruits.includes(a.fruit.id);
        const bIsSeed = selectedFruits.includes(b.fruit.id);
        return (bIsSeed ? 1 : 0) - (aIsSeed ? 1 : 0);
      })
      .slice(0, 3);
  }, [candidatePool, fruitStats, selectedFruits]);

  const roundNum = validComparisonsCount + 1;
  const estimatedTotal = Math.max(12, Math.min(24, validComparisonsCount + (validComparisonsCount < 12 ? (12 - validComparisonsCount) : 4)));
  const contextualMessage = getContextualMessage(roundNum);

  // Confidence & Provisional Assessment flags
  const leaderGap = top3.length >= 2 ? (top3[0].stats.rating - top3[1].stats.rating) : 0;
  const isConfidenceEmerging = validComparisonsCount >= 6 && leaderGap >= 35;

  // 3. Bradley-Terry Online Ranking & Choice Handler
  const handleChoice = useCallback((choice: ComparisonChoice) => {
    if (isCommitting || !currentPair) return;
    setIsCommitting(true);
    setLastAction(choice);
    
    // Instead of duplicating store business logic here, use the store's built-in recordChoice
    // which already correctly implements Bradley-Terry rating updates, uncertainty, and stopping rules.
    const store = useSessionStore.getState();
    store.recordChoice(choice);
    
    // The store's recordChoice is synchronous and immediately advances nextRound or sets isFinished.
    setTimeout(() => {
      setIsCommitting(false);
      setLastAction(null);
    }, 350);
  }, [currentPair, isCommitting]);

  // Keyboard shortcut support (1/A, 2/B, 3/W for Both, 4/N for Neither, S/Space for Skip)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCommitting || !currentPair) return;
      const key = e.key.toLowerCase();
      if (key === '1' || key === 'a') {
        handleChoice('A');
      } else if (key === '2' || key === 'b') {
        handleChoice('B');
      } else if (key === '3' || key === 'w') {
        handleChoice('Both');
      } else if (key === '4' || key === 'n') {
        handleChoice('Neither');
      } else if (key === 's' || key === ' ' || key === 'arrowright') {
        handleChoice('Skip');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleChoice, isCommitting, currentPair]);

  // Manual reset / restart clean session
  const handleStartOver = () => {
    useSessionStore.getState().startOver();
    setStep('select_fruits');
  };

  // Loading state if pair is resolving
  if (!currentPair || !fruitA || !fruitB) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--background-app)] font-[family-name:var(--font-family-body)] p-6 text-center select-none">
        <div className="w-12 h-12 rounded-full border-2 border-[var(--border-color)] border-t-[var(--accent-primary)] animate-spin mb-4" />
        <div className="text-[var(--accent-primary)] font-[family-name:var(--font-family-display)] text-xl font-medium tracking-wide">
          Distilling Taste Archetypes...
        </div>
        <p className="text-[var(--text-secondary)] text-sm mt-2 max-w-sm">
          Calculating botanical preferences across 60 specimen dimensions.
        </p>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen flex flex-col bg-[var(--background-app)] text-[var(--text-primary)] px-4 sm:px-6 max-w-6xl mx-auto selection:bg-[var(--accent-secondary)]/20"
      style={{
        paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 1.25rem)',
        paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 2rem)',
        paddingLeft: 'calc(var(--safe-area-inset-left, 0px) + 1rem)',
        paddingRight: 'calc(var(--safe-area-inset-right, 0px) + 1rem)',
      }}
    >
      {/* Top Bar with Stage & Reset Controls */}
      <div className="flex items-center justify-between w-full mb-3 pb-2 border-b border-[var(--border-color)]/25">
        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4 text-[var(--accent-primary)]" />
          <span className="font-[family-name:var(--font-family-display)] text-xs uppercase tracking-widest text-[var(--accent-secondary)] font-semibold">
            FRUIT ATLAS • Botanical Arena
          </span>
        </div>

        <button
          type="button"
          onClick={handleStartOver}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-serif text-[var(--text-secondary)] hover:text-[var(--accent-tertiary)] hover:bg-[var(--background-surface)] border border-[var(--border-color)]/30 transition-colors cursor-pointer"
          title="Restart discovery with new 4 seeds"
        >
          <RotateCcw size={12} />
          <span>Re-select 4 Seeds • 重新选择</span>
        </button>
      </div>

      {/* Header & Adaptive Progress */}
      <header className="flex flex-col items-center mb-6 sm:mb-8 text-center">
        <div className="flex items-center gap-2 mb-1.5 flex-wrap justify-center">
          <span className="text-xs uppercase tracking-widest text-[var(--accent-secondary)] font-[family-name:var(--font-family-body)] font-semibold">
            Pairwise Preference Learning
          </span>

          {provisionalResult && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--accent-tertiary)]/10 text-[var(--accent-tertiary)] border border-[var(--accent-tertiary)]/30">
              <AlertCircle size={11} />
              Provisional Stage • 初步研判
            </span>
          )}

          {!provisionalResult && isConfidenceEmerging && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] border border-[var(--accent-primary)]/30">
              <TrendingUp size={11} />
              Palate Signal Emerging • 本命轮廓初现
            </span>
          )}
        </div>

        <h1 className="font-[family-name:var(--font-family-display)] text-2xl sm:text-3xl md:text-4xl text-[var(--accent-primary)] font-bold mb-2">
          Which Speaks to Your Palate?
        </h1>
        
        <div className="flex items-center justify-center flex-wrap gap-2 text-[var(--text-secondary)] font-[family-name:var(--font-family-body)] text-xs sm:text-sm mb-3">
          <span className="font-semibold text-[var(--accent-primary)] bg-[var(--background-surface)] px-2.5 py-0.5 rounded-full border border-[var(--border-color)]/30">
            Round {roundNum} of ~{estimatedTotal}
          </span>
          <span className="text-[var(--border-color)] hidden sm:inline">•</span>
          <span className="italic text-[var(--text-secondary)]/90">{contextualMessage}</span>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="w-full max-w-md">
          <div className="h-2.5 bg-[var(--background-surface)] rounded-full overflow-hidden p-0.5 border border-[var(--border-color)]/50 relative shadow-inner">
            <div 
              className="h-full bg-gradient-to-r from-[var(--accent-secondary)] to-[var(--accent-primary)] rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.min(100, Math.max(5, (validComparisonsCount / estimatedTotal) * 100))}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-[var(--text-secondary)] mt-1.5 px-1 font-serif">
            <span>Min 12 comparisons</span>
            <span className="font-semibold text-[var(--accent-primary)]">Target 12–20</span>
            <span>Max 24 ceiling</span>
          </div>
        </div>
      </header>

      {/* Comparison Arena: Pairwise Panels */}
      <main className="flex-1 flex flex-col items-center justify-center relative w-full">
        <AnimatePresence mode="wait">
          <motion.div 
            key={`${fruitA.id}-${fruitB.id}`}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            className="flex flex-col md:flex-row items-stretch justify-center gap-5 sm:gap-8 md:gap-10 w-full max-w-4xl"
          >
            <FruitPanel 
              fruit={fruitA} 
              label="A" 
              keyShortcut="1"
              onChoose={() => handleChoice('A')} 
              isSelected={lastAction === 'A'}
              disabled={isCommitting}
            />
            
            {/* Vintage Monogram VS Divider */}
            <div className="flex md:flex-col justify-center items-center py-2 md:py-0 px-2 select-none">
              <div className="h-[1px] md:h-20 w-16 md:w-[1px] bg-[var(--border-color)]/40 md:mb-3" />
              <div className="w-10 h-10 rounded-full border border-[var(--border-color)] bg-[var(--background-surface)] shadow-xs flex items-center justify-center">
                <span className="font-[family-name:var(--font-family-display)] italic text-[var(--accent-tertiary)] text-lg font-serif">
                  vs
                </span>
              </div>
              <div className="h-[1px] md:h-20 w-16 md:w-[1px] bg-[var(--border-color)]/40 md:mt-3" />
            </div>
            
            <FruitPanel 
              fruit={fruitB} 
              label="B" 
              keyShortcut="2"
              onChoose={() => handleChoice('B')} 
              isSelected={lastAction === 'B'}
              disabled={isCommitting}
            />
          </motion.div>
        </AnimatePresence>

        {/* Nuanced Decision Controls (Both / Neither / Skip) */}
        <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4 mt-7 mb-3 w-full max-w-lg">
          <button 
            type="button"
            disabled={isCommitting}
            onClick={() => handleChoice('Both')}
            className={`flex-1 sm:flex-initial px-5 sm:px-7 py-2.5 rounded-full border border-[var(--border-color)] text-[var(--accent-primary)] font-[family-name:var(--font-family-button)] text-xs sm:text-sm font-medium shadow-xs bg-[var(--background-surface)] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              isCommitting 
                ? 'opacity-60 cursor-not-allowed' 
                : 'hover:bg-[var(--background-app)] hover:border-[var(--accent-secondary)] active:scale-95'
            }`}
            title="I enjoy both fruits equally [Key: 3]"
          >
            <Heart size={14} className="text-[var(--accent-tertiary)] fill-[var(--accent-tertiary)]/20" />
            <span>Both Appeal • 难分伯仲</span>
            <span className="hidden sm:inline text-[10px] text-[var(--text-secondary)] opacity-70">(3)</span>
          </button>

          <button 
            type="button"
            disabled={isCommitting}
            onClick={() => handleChoice('Neither')}
            className={`flex-1 sm:flex-initial px-5 sm:px-7 py-2.5 rounded-full border border-[var(--border-color)]/70 text-[var(--text-secondary)] font-[family-name:var(--font-family-button)] text-xs sm:text-sm bg-[var(--background-surface)]/50 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              isCommitting 
                ? 'opacity-60 cursor-not-allowed' 
                : 'hover:bg-[var(--background-surface)] hover:text-[var(--accent-tertiary)] hover:border-[var(--accent-tertiary)]/50 active:scale-95'
            }`}
            title="Neither appeals to me [Key: 4]"
          >
            <Ban size={13} className="text-[var(--text-secondary)]" />
            <span>Neither • 皆不心动</span>
            <span className="hidden sm:inline text-[10px] text-[var(--text-secondary)] opacity-70">(4)</span>
          </button>

          <button 
            type="button"
            disabled={isCommitting}
            onClick={() => handleChoice('Skip')}
            className={`px-4 py-2.5 text-[var(--text-secondary)] font-[family-name:var(--font-family-body)] tracking-wider uppercase text-xs border-b border-dashed border-[var(--border-color)]/60 hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] flex items-center gap-1 transition-colors cursor-pointer ${
              isCommitting ? 'opacity-60 cursor-not-allowed' : ''
            }`}
            title="Skip without updating preference [Key: S / Space]"
          >
            <span>Skip / 跳过</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <p className="text-[11px] text-[var(--border-color)] font-serif italic text-center max-w-sm">
          Neither records low preference without forced relative bias. Skip does not affect scores.
        </p>
      </main>

      {/* Mini Scoreboard: Live Bradley-Terry Preference Standings */}
      <footer className="mt-6 md:mt-10 w-full max-w-2xl mx-auto pb-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-[1px] bg-[var(--border-color)]/30" />
          <div className="flex items-center gap-1.5 text-[var(--accent-secondary)]">
            <Award size={13} />
            <h3 className="font-[family-name:var(--font-family-display)] text-xs uppercase tracking-widest italic font-semibold">
              Live Bradley-Terry Standings • 实时领先果格
            </h3>
          </div>
          <div className="flex-1 h-[1px] bg-[var(--border-color)]/30" />
        </div>
        
        <div className="grid grid-cols-3 gap-3 sm:gap-6">
          {top3.map(({ fruit: f, stats }, idx) => (
            <div 
              key={f.id} 
              className={`flex flex-col items-center gap-1 p-2.5 sm:p-3 rounded-xl border transition-all ${
                idx === 0 
                  ? 'bg-[var(--background-surface)] border-[var(--accent-primary)]/40 shadow-xs' 
                  : 'bg-[var(--background-surface)]/60 border-[var(--border-color)]/30'
              }`}
            >
              <div className="relative">
                <div className="text-2xl sm:text-3xl bg-[var(--background-app)] w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full border border-[var(--border-color)] shadow-2xs">
                  <span className="select-none">{f.emoji}</span>
                </div>
                <div className={`absolute -top-1 -right-1 text-[10px] w-5 h-5 flex items-center justify-center rounded-full shadow-xs font-bold text-white ${
                  idx === 0 
                    ? 'bg-[var(--accent-tertiary)]' 
                    : idx === 1 
                      ? 'bg-[var(--accent-primary)]' 
                      : 'bg-[var(--accent-secondary)]'
                }`}>
                  {idx + 1}
                </div>
              </div>

              <div className="text-xs sm:text-sm text-[var(--accent-primary)] font-[family-name:var(--font-family-body)] font-semibold text-center truncate max-w-[100px] mt-0.5">
                {f.name} <span className="font-normal font-serif text-[11px] text-[var(--text-primary)]">({f.nameZh})</span>
              </div>

              <div className="flex items-center gap-1 text-[11px] text-[var(--accent-secondary)] font-mono">
                <span>{stats.rating} pts</span>
                {stats.wins > 0 && (
                  <span className="text-[10px] text-[var(--accent-tertiary)] font-serif">({stats.wins}W)</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}
