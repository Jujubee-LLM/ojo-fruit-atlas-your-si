import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSessionStore } from '@/stores/sessionStore';
import {
  fruitsData,
  Fruit,
  fruitMap,
  PERSONALITY_DISCLAIMER_ZH,
  PERSONALITY_DISCLAIMER_EN,
} from '@/stores/fruitsData';
import { BotanicalFruitFrame } from '@/components';
import { getFruitCommunityNote, getFruitZhihuPortrait, getZhihuPortraitLabel } from '@/stores/zhihuInsights';
import { Leaf, Sparkles, AlertCircle, ArrowRight, Award, Compass, Feather } from 'lucide-react';

export default function RevealPage() {
  const winningFruitId = useSessionStore((state) => state.winningFruit);
  const provisionalResult = useSessionStore((state) => state.provisionalResult);
  const candidatePool = useSessionStore((state) => state.candidatePool);
  const fruitStats = useSessionStore((state) => state.fruitStats);
  const setSavedStep = useSessionStore((state) => state.setSavedStep);
  const setStep = useSessionStore((state) => state.setStep);

  // Derive the best candidate if winningFruit is not explicitly set in store
  const resolvedWinnerId =
    winningFruitId ||
    (() => {
      if (candidatePool && candidatePool.length > 0) {
        const sorted = [...candidatePool].sort(
          (a, b) => (fruitStats[b]?.rating || 0) - (fruitStats[a]?.rating || 0)
        );
        return sorted[0];
      }
      return 'apple';
    })();

  const fruit: Fruit =
    fruitMap[resolvedWinnerId] ||
    fruitsData.find((f) => f.id === resolvedWinnerId) ||
    fruitsData[0];

  const communityNote = getFruitCommunityNote(fruit.id);
  const zhihuPortrait = getFruitZhihuPortrait(fruit.id);

  const [phase, setPhase] = useState<'countdown' | 'reveal'>('countdown');
  const [count, setCount] = useState(3);
  const [showCTA, setShowCTA] = useState(false);

  // Update saved step in store for persistence
  useEffect(() => {
    if (typeof setSavedStep === 'function') {
      setSavedStep('reveal');
    }
  }, [setSavedStep]);

  // Countdown timer logic
  useEffect(() => {
    if (phase === 'countdown') {
      if (count > 0) {
        const timer = setTimeout(() => setCount((prev) => prev - 1), 850);
        return () => clearTimeout(timer);
      } else {
        setPhase('reveal');
      }
    }
  }, [count, phase]);

  // Delayed reveal of the CTA button
  useEffect(() => {
    if (phase === 'reveal') {
      const timer = setTimeout(() => setShowCTA(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  const handleSkipCountdown = () => {
    setCount(0);
    setPhase('reveal');
    setShowCTA(true);
  };

  const handleRevealCard = () => {
    if (typeof setSavedStep === 'function') {
      setSavedStep('card');
    }
    setStep('card');
  };

  // Botanical Petal & Leaf Burst Animation
  const PetalBurst = () => {
    const petals = Array.from({ length: 28 });
    const colors = [
      'var(--accent-primary)',
      'var(--accent-secondary)',
      'var(--accent-tertiary)',
      'var(--border-color)',
    ];

    return (
      <div
        className="absolute inset-0 pointer-events-none flex items-center justify-center z-20 overflow-visible"
        aria-hidden="true"
      >
        {petals.map((_, i) => {
          const angle = (i * 360) / petals.length;
          const radius = 175 + (i % 5) * 36;
          const color = colors[i % colors.length];
          const isLarge = i % 3 === 0;

          return (
            <motion.div
              key={i}
              className="absolute"
              style={{ color }}
              initial={{ scale: 0, x: 0, y: 0, rotate: 0, opacity: 0.95 }}
              animate={{
                scale: [0, 1.35, 1.05, 0],
                x: Math.cos((angle * Math.PI) / 180) * radius,
                y: Math.sin((angle * Math.PI) / 180) * radius,
                rotate: angle + (i % 2 === 0 ? 160 : -160),
                opacity: [1, 1, 0.75, 0],
              }}
              transition={{
                duration: 2.4,
                ease: [0.22, 1, 0.36, 1],
                delay: 0.08 + (i % 7) * 0.035,
              }}
            >
              {i % 3 === 0 ? (
                <Leaf size={isLarge ? 26 : 18} />
              ) : i % 3 === 1 ? (
                <Sparkles size={isLarge ? 22 : 14} />
              ) : (
                <div
                  className="w-2.5 h-4 rounded-full border border-current opacity-70"
                  style={{
                    transform: `rotate(${angle}deg)`,
                    backgroundColor: 'currentColor',
                  }}
                />
              )}
            </motion.div>
          );
        })}
      </div>
    );
  };

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center bg-[var(--background-app)] text-[var(--text-primary)] relative selection:bg-[var(--accent-primary)] selection:text-[var(--text-inverse)]"
      style={{
        paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 2rem)',
        paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 2.5rem)',
        paddingLeft: 'calc(var(--safe-area-inset-left, 0px) + 1.25rem)',
        paddingRight: 'calc(var(--safe-area-inset-right, 0px) + 1.25rem)',
      }}
    >
      {/* Decorative Vintage Botanical Border & Folio Stamp */}
      <div
        className="absolute inset-3 sm:inset-6 md:inset-8 border border-[var(--border-color)]/30 rounded-2xl pointer-events-none flex flex-col justify-between p-4 sm:p-6"
        aria-hidden="true"
      >
        <div className="flex justify-between items-center text-[var(--accent-secondary)]/50">
          <div className="flex items-center gap-2">
            <Feather size={14} className="text-[var(--border-color)]" />
            <span className="text-[11px] sm:text-xs uppercase tracking-widest font-[family-name:var(--font-family-body)]">
              FRUIT ATLAS • Botanical Monograph
            </span>
          </div>
          <span className="text-xs font-[family-name:var(--font-family-display)] italic text-[var(--accent-tertiary)]/70">
            Folio Reveal № {fruit.id.toUpperCase()}
          </span>
        </div>

        <div className="flex justify-between items-center text-[var(--accent-secondary)]/40 text-[10px] sm:text-[11px] tracking-wider uppercase font-[family-name:var(--font-family-body)]">
          <span>Plate LX • Specimen Unveiled</span>
          <span>Naturalis Historia Pomorum</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'countdown' ? (
          <motion.div
            key="countdown-container"
            className="flex flex-col items-center justify-center text-center z-10 max-w-lg px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.4 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--background-surface)] border border-[var(--border-color)]/50 text-xs sm:text-sm text-[var(--accent-secondary)] tracking-widest uppercase mb-8 shadow-xs">
              <Sparkles size={14} className="text-[var(--accent-primary)] animate-pulse" />
              <span>Decanting Preference Signals • 正在锁定本命果格</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`digit-${count}`}
                initial={{ opacity: 0, scale: 0.4, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.25, y: -15 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="text-[var(--accent-primary)] text-8xl sm:text-9xl md:text-[10rem] font-[family-name:var(--font-family-display)] font-bold leading-none select-none drop-shadow-sm my-4"
              >
                {count > 0 ? count : '✦'}
              </motion.div>
            </AnimatePresence>

            <p className="text-[var(--accent-secondary)] font-[family-name:var(--font-family-body)] italic text-lg sm:text-xl mt-4 mb-8 max-w-sm leading-relaxed">
              Synthesizing pairwise comparisons across flavor, texture &amp; serendipity...
            </p>

            <button
              type="button"
              onClick={handleSkipCountdown}
              className="text-xs sm:text-sm text-[var(--accent-tertiary)] hover:underline opacity-85 hover:opacity-100 transition-opacity flex items-center gap-1.5 font-[family-name:var(--font-family-body)] tracking-wide cursor-pointer py-1 px-3 rounded-md hover:bg-[var(--accent-tertiary)]/5"
            >
              <span>Skip countdown / 直接揭晓</span>
              <ArrowRight size={13} />
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="reveal-content"
            className="flex flex-col items-center justify-center text-center relative z-10 w-full max-w-2xl px-4 py-2"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Header Badge */}
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="flex items-center gap-2 mb-2"
            >
              <Award size={18} className="text-[var(--accent-secondary)]" />
              <span className="text-xs sm:text-sm uppercase tracking-widest text-[var(--accent-secondary)] font-[family-name:var(--font-family-body)] font-semibold">
                Your Soul Fruit Champion • 本命水果揭晓
              </span>
            </motion.div>

            {/* Provisional Assessment Badge if stopping condition had low confidence */}
            {provisionalResult && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.45, duration: 0.5 }}
                className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-medium bg-[var(--accent-tertiary)]/10 text-[var(--accent-tertiary)] border border-[var(--accent-tertiary)]/30 mb-4 shadow-xs"
              >
                <AlertCircle size={14} className="shrink-0" />
                <span>Provisional Finding • 有限轮次初步结论（偏好接近）</span>
              </motion.div>
            )}

            {/* Champion Fruit Frame & Confetti Petal Burst */}
            <div className="relative my-3 sm:my-4 flex justify-center items-center">
              <PetalBurst />
              <motion.div
                initial={{ scale: 0.45, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 110,
                  damping: 13,
                  delay: 0.2,
                }}
              >
                <BotanicalFruitFrame
                  emoji={fruit.emoji}
                  size="xl"
                  shape="circle"
                  highlighted={true}
                  showFlourishes={true}
                  className="relative z-10 bg-[var(--background-surface)] shadow-2xl border-4 border-[var(--border-color)]"
                />
              </motion.div>
            </div>

            {/* Fruit Primary Name (English & Chinese) */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.7 }}
              className="mt-3 mb-1"
            >
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-[family-name:var(--font-family-display)] font-[number:var(--font-weight-display)] text-[var(--accent-primary)] leading-tight tracking-[var(--letter-spacing-display)]">
                {fruit.nameZh ? `${fruit.nameZh} · ${fruit.name}` : fruit.name}
              </h1>
            </motion.div>

            {/* Botanical Personality Titles (Chinese & English) */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.7 }}
              className="mb-3"
            >
              <h2 className="text-xl sm:text-2xl font-[family-name:var(--font-family-display)] text-[var(--accent-tertiary)] font-[number:var(--font-weight-h2)] italic">
                {fruit.personalityTitleZh}
              </h2>
              <p className="text-xs sm:text-sm uppercase tracking-widest text-[var(--accent-secondary)] font-[family-name:var(--font-family-body)] mt-0.5">
                {fruit.personalityTitleEn}
              </p>
            </motion.div>

            {/* Keyword Chips */}
            {fruit.personalityKeywordsZh && fruit.personalityKeywordsZh.length > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.95, duration: 0.6 }}
                className="flex items-center justify-center flex-wrap gap-2 mb-4"
              >
                {fruit.personalityKeywordsZh.map((kw, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-0.5 text-xs font-[family-name:var(--font-family-body)] bg-[var(--background-surface)] text-[var(--accent-secondary)] rounded-full border border-[var(--border-color)]/40 shadow-xs"
                  >
                    #{kw}
                  </span>
                ))}
                <span className="px-3 py-0.5 text-xs font-[family-name:var(--font-family-body)] bg-[var(--background-surface)] text-[var(--accent-primary)] rounded-full border border-[var(--border-color)]/40 italic">
                  {fruit.category} Family
                </span>
              </motion.div>
            )}

            {/* Literary Personality Vignette (Distinctive Chinese Metaphor) */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1, duration: 0.75 }}
              className="max-w-md mx-auto mb-3 bg-[var(--background-surface)]/80 backdrop-blur-xs px-6 py-3.5 rounded-2xl border border-[var(--border-color)]/35 shadow-xs"
            >
              <p className="text-sm sm:text-base text-[var(--text-primary)] font-[family-name:var(--font-family-body)] leading-relaxed italic text-balance">
                “{fruit.personalityDescriptionZh || fruit.personalityDescription}”
              </p>
              {fruit.personalityTaglineEn && (
                <p className="text-xs text-[var(--accent-secondary)] font-[family-name:var(--font-family-display)] italic mt-2 border-t border-[var(--border-color)]/20 pt-1.5">
                  — {fruit.personalityTaglineEn}
                </p>
              )}
            </motion.div>

            {communityNote && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.15, duration: 0.5 }}
                className="max-w-md mx-auto mb-2"
              >
                <p className="text-[11px] text-[var(--accent-secondary)]/90 font-[family-name:var(--font-family-body)] leading-relaxed italic">
                  口味印象：{communityNote}
                </p>
              </motion.div>
            )}

            {zhihuPortrait && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.22, duration: 0.5 }}
                className="max-w-md mx-auto mb-4"
              >
                <p className="text-[11px] text-[var(--accent-primary)]/90 font-[family-name:var(--font-family-body)] leading-relaxed">
                  <span className="font-semibold">{getZhihuPortraitLabel(zhihuPortrait.basis)}</span>
                  {zhihuPortrait.text}
                </p>
              </motion.div>
            )}

            {/* Personality System Disclaimer */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.3, duration: 0.6 }}
              className="text-[11px] text-[var(--border-color)]/90 font-[family-name:var(--font-family-body)] max-w-sm mx-auto mb-4 leading-normal"
            >
              <p>{PERSONALITY_DISCLAIMER_ZH}</p>
            </motion.div>

            {/* CTA Button Slot */}
            <div className="min-h-[4.75rem] flex items-center justify-center">
              <AnimatePresence>
                {showCTA && (
                  <motion.button
                    initial={{ opacity: 0, y: 18, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.95 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    onClick={handleRevealCard}
                    className="px-8 py-3.5 sm:py-4 bg-[var(--accent-primary)] text-[var(--text-inverse)] font-[family-name:var(--font-family-button)] text-[length:var(--font-size-button)] tracking-[var(--letter-spacing-button)] rounded-full hover:bg-[var(--accent-primary)]/90 transition-all duration-300 shadow-xl hover:shadow-2xl flex items-center justify-center gap-3 group focus:outline-none focus:ring-4 focus:ring-[var(--accent-primary)]/20 active:scale-[0.98] cursor-pointer"
                  >
                    <span>Reveal Your Personality Card</span>
                    <span className="transform group-hover:translate-x-1.5 transition-transform duration-300">
                      →
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
