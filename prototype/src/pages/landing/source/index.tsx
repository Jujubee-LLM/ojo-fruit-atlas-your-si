import React from 'react';
import { Leaf } from 'lucide-react';
import { useSessionStore } from '@/stores/sessionStore';
import { fruitsData } from '@/stores/fruitsData';
import { getFeaturedInsights, getKnowledgeStats } from '@/stores/zhihuInsights';
import { ZhihuInsightCard } from '@/components/ZhihuInsightCard';

export default function LandingPage() {
  const { hasSavedSession, isFinished, candidatePool, startOver, setStep } = useSessionStore();
  const zhihuFeatured = getFeaturedInsights(2);
  const kbStats = getKnowledgeStats();

  const handleStart = () => {
    startOver();
    setStep('select_fruits');
  };

  const handleResume = () => {
    if (isFinished) {
      setStep('card');
    } else if (candidatePool.length > 0) {
      setStep('compare');
    } else {
      setStep('select_fruits');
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

      <div className="relative z-10 w-full max-w-6xl px-6 grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left Column */}
        <div className="md:col-span-5 flex flex-col justify-center items-start text-left py-8">
          <div className="text-[var(--text-secondary)] text-sm tracking-[0.2em] uppercase mb-8 font-[family-name:var(--font-family-caption)]">
            FOLIO I · HERBARIUM OF TASTE
          </div>
          
          <div className="flex flex-row items-start mb-8">
            <h1 
              className="text-[var(--text-primary)] font-[family-name:var(--font-family-display)] font-[number:var(--font-weight-display)] leading-[1.1] text-[3.5rem] sm:text-[5.5rem] lg:text-[7.5rem]"
              style={{ letterSpacing: 'var(--letter-spacing-display)' }}
            >
              FRUIT<br />ATLAS
            </h1>
            <h2
              className="text-[var(--accent-tertiary)] font-[family-name:var(--font-family-h2)] text-[length:var(--font-size-h2)] font-[number:var(--font-weight-h2)] tracking-[var(--letter-spacing-h2)] ml-6 mt-4"
              style={{ writingMode: 'vertical-rl' }}
            >
              寻找你的本命水果
            </h2>
          </div>
          
          <p 
            className="text-[var(--text-primary)] mb-10 max-w-sm opacity-90 font-[family-name:var(--font-family-body-lg)] text-[length:var(--font-size-body-lg)] font-[number:var(--font-weight-body-lg)] tracking-[var(--letter-spacing-body-lg)] leading-[var(--line-height-body-lg)]"
          >
            A playful botanical journey to discover your true fruit personality through the art of choice.
          </p>

          <div className="flex flex-col items-start gap-4 w-full max-w-xs">
            <button 
              onClick={handleStart}
              className="w-full bg-[var(--accent-primary)] text-[var(--text-inverse)] py-4 px-8 rounded-full hover:bg-[var(--accent-primary)]/90 transition-all shadow-md active:scale-95 flex items-center justify-center font-[family-name:var(--font-family-button)] text-[length:var(--font-size-button)] font-[number:var(--font-weight-button)] tracking-[var(--letter-spacing-button)] leading-[var(--line-height-button)] cursor-pointer"
            >
              Begin Your Journey
            </button>

            {hasSavedSession && (
              <div className="w-full mt-2 bg-[var(--background-surface)] border border-[var(--border-color)] rounded-xl p-4 flex flex-col items-start gap-3 shadow-sm">
                <span 
                  className="text-[var(--text-secondary)] opacity-90 font-[family-name:var(--font-family-caption)] text-[length:var(--font-size-caption)] font-[number:var(--font-weight-caption)] w-full text-center"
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

        {/* Right Column */}
        <div className="md:col-span-7 flex flex-col justify-center py-8">
          <div className="text-center text-[var(--text-secondary)] tracking-[0.1em] text-sm mb-6 uppercase font-[family-name:var(--font-family-caption)]">
            PLATE INDEX · 60 SPECIMENS
          </div>
          
          <div className="grid grid-cols-3 md:grid-cols-4 border-l border-t border-[var(--border-color)]">
            {fruitsData.slice(0, 12).map((fruit, idx) => {
              const displayNum = String(idx + 1).padStart(2, '0');
              return (
                <div key={fruit.id} className="relative min-h-[96px] sm:min-h-[120px] border-r border-b border-[var(--border-color)] flex flex-col items-center justify-center p-2 bg-transparent">
                  <div className="absolute top-2 left-2 text-[10px] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
                    Pl. {displayNum}
                  </div>
                  <div className="text-[2.5rem] leading-none filter drop-shadow-sm mb-2 opacity-90 transition-transform duration-500 hover:scale-110">
                    {fruit.emoji}
                  </div>
                  <div className="flex flex-col items-center text-center mt-auto">
                    <span className="text-[10px] uppercase tracking-wider text-[var(--text-primary)] font-[family-name:var(--font-family-caption)] leading-tight">{fruit.name}</span>
                    <span className="text-[11px] text-[var(--text-secondary)] font-[family-name:var(--font-family-body)] leading-tight">{fruit.nameZh}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-center">
            <div className="text-[var(--text-primary)] font-[family-name:var(--font-family-caption)] tracking-widest text-sm mb-4">
              I 选四 · II 对决 · III 本命
            </div>
            <div className="flex gap-4">
              {['I', 'II', 'III', 'IV'].map((label) => (
                <div key={label} className="w-10 h-10 rounded-full border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)] text-xs bg-transparent">
                  {label}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10">
            <div className="text-center text-[var(--text-secondary)] tracking-[0.1em] text-sm mb-4 uppercase font-[family-name:var(--font-family-caption)]">
              知乎怎么说 · FROM ZHIHU
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {zhihuFeatured.map((insight) => (
                <ZhihuInsightCard key={insight.url} insight={insight} />
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] text-[var(--text-secondary)]/80 font-[family-name:var(--font-family-caption)]">
              知识库来自知乎 {kbStats.knowledgeTotal} 条内容（{kbStats.answers} 回答 + {kbStats.articles} 文章），此处展示精选引用
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
