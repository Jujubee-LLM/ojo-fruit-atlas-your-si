import React, { useState, useEffect } from 'react';
import { Search, ArrowLeft, Check, Sparkles, X, Leaf } from 'lucide-react';
import { fruitsData, FruitCategory, Fruit } from '@/stores/fruitsData';
import { useSessionStore } from '@/stores/sessionStore';
import { BotanicalFruitFrame } from '@/components';

export default function SelectFruitsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FruitCategory | 'All'>('All');
  
  const selectedFruits = useSessionStore(state => state.selectedFruits);
  const toggleFruit = useSessionStore(state => state.toggleFruit);
  const confirmSelection = useSessionStore(state => state.confirmSelection);
  const startOver = useSessionStore(state => state.startOver);
  const isFinished = useSessionStore(state => state.isFinished);
  const validComparisonsCount = useSessionStore(state => state.validComparisonsCount);

  // Clear stale session if the user arrives here after already playing or finishing a run
  useEffect(() => {
    if (isFinished || validComparisonsCount > 0) {
      startOver();
    }
  }, [isFinished, validComparisonsCount, startOver]);

  const categories: (FruitCategory | 'All')[] = [
    'All', 'Tropical', 'Berry', 'Citrus', 'Stone Fruit', 'Pome', 'Melon', 'Exotic'
  ];

  const filteredFruits = fruitsData.filter(f => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || 
      f.name.toLowerCase().includes(query) || 
      f.nameZh.includes(query) ||
      f.category.toLowerCase().includes(query) ||
      f.flavorTags.some(t => t.toLowerCase().includes(query)) ||
      f.textureTags.some(t => t.toLowerCase().includes(query)) ||
      f.vibeTags.some(t => t.toLowerCase().includes(query)) ||
      f.keywords.some(k => k.toLowerCase().includes(query));
    const matchesCategory = selectedCategory === 'All' || f.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleConfirm = () => {
    if (selectedFruits.length === 4) {
      confirmSelection();
      if (typeof window !== 'undefined' && (window as any).App) {
        (window as any).App.transitionTo('discover');
      }
    }
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && (window as any).App) {
      (window as any).App.transitionTo('landing');
    }
  };

  const selectedFruitObjects = selectedFruits
    .map(id => fruitsData.find(f => f.id === id))
    .filter((f): f is Fruit => Boolean(f));

  return (
    <div className="min-h-screen bg-[var(--background-app)] text-[var(--text-primary)] flex flex-col selection:bg-[var(--accent-secondary)]/20 selection:text-[var(--accent-primary)]">
      {/* Decorative Vintage Top Trim */}
      <div className="w-full h-1.5 bg-gradient-to-r from-[var(--border-color)]/20 via-[var(--accent-primary)]/40 to-[var(--border-color)]/20" />

      {/* Sticky Header & Botanical Catalog Filters */}
      <header className="sticky top-0 z-30 bg-[var(--background-app)]/95 backdrop-blur-md border-b border-[var(--border-color)]/30 pb-4 pt-[calc(0.75rem+var(--safe-area-inset-top,0px))] px-4 sm:px-6 md:px-8 shadow-[0_2px_12px_rgba(44,24,16,0.04)]">
        <div className="max-w-6xl mx-auto">
          {/* Top Bar with Navigation & Title */}
          <div className="flex items-center justify-between mb-3 relative">
            <button 
              type="button"
              onClick={handleBack} 
              aria-label="Return to Landing"
              className="group flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-color)]/40 bg-[var(--background-surface)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-all shadow-xs z-10"
            >
              <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
              <span className="font-[family-name:var(--font-family-button)] text-[length:var(--font-size-caption)] uppercase tracking-wider font-medium">Landing</span>
            </button>

            <div className="text-center absolute inset-x-0 pointer-events-none flex flex-col items-center justify-center">
              <span className="text-[10px] uppercase tracking-[0.25em] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)] opacity-90 hidden sm:block">
                Herbarium Compendium · Volume I
              </span>
              <h1 className="font-[family-name:var(--font-family-h1)] text-[length:var(--font-size-h2)] sm:text-[length:var(--font-size-h1)] text-[var(--accent-primary)] font-[number:var(--font-weight-h1)] tracking-[var(--letter-spacing-h1)]">
                Select Four Fruits
              </h1>
            </div>

            {/* Right Slot: Mini Indicator */}
            <div className="flex items-center gap-1.5 text-[length:var(--font-size-caption)] text-[var(--text-secondary)] bg-[var(--background-surface)] px-3 py-1 rounded-full border border-[var(--border-color)]/30 font-[family-name:var(--font-family-caption)]">
              <Leaf size={14} className="text-[var(--accent-secondary)]" />
              <span className="hidden sm:inline font-semibold text-[var(--accent-primary)]">{selectedFruits.length}</span>
              <span className="hidden sm:inline">of 4 chosen</span>
              <span className="sm:hidden font-semibold text-[var(--accent-primary)]">{selectedFruits.length}/4</span>
            </div>
          </div>

          <p className="text-center text-[length:var(--font-size-body)] text-[var(--text-secondary)] max-w-xl mx-auto mb-4 font-[family-name:var(--font-family-body)] italic hidden md:block">
            “Select exactly four fruits that resonate with your palate to seed the discovery matrix.”<br/>
            请选择四种你偏爱的水果，开启味觉探索之旅。
          </p>

          {/* Search Bar & Category Filter Pills */}
          <div className="flex flex-col md:flex-row gap-3 md:gap-4 items-center">
            {/* Search Input */}
            <div className="relative w-full md:w-80 shrink-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--border-color)] pointer-events-none" size={17} />
              <input 
                type="text" 
                placeholder="Search by fruit name or flavor..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2 rounded-full border border-[var(--border-color)]/70 bg-[var(--background-surface)] text-[length:var(--font-size-body)] font-[family-name:var(--font-family-body)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--accent-secondary)]/50 focus:border-[var(--accent-secondary)] transition-all shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-0.5"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Category Tabs */}
            <div className="flex-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] w-full">
              <div className="flex gap-1.5 sm:gap-2 min-w-max pb-0.5 px-0.5" role="tablist" aria-label="Fruit categories">
                {categories.map(cat => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 sm:px-4 py-1.5 rounded-full text-[length:var(--font-size-caption)] font-[family-name:var(--font-family-button)] tracking-wide transition-all border ${
                        isActive 
                          ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)] shadow-sm font-semibold' 
                          : 'bg-[var(--background-surface)] text-[var(--text-primary)] border-[var(--border-color)]/50 hover:border-[var(--border-color)] hover:bg-[var(--border-color)]/10 font-medium'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Botanical Grid */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 md:px-8 py-6 md:py-8 pb-48">
        {filteredFruits.length === 0 ? (
          <div className="text-center py-20 px-4 rounded-2xl border-2 border-dashed border-[var(--border-color)]/40 bg-[var(--background-surface)]/60 my-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--background-app)] flex items-center justify-center border border-[var(--border-color)]/40 text-2xl">
              🍂
            </div>
            <h3 className="font-[family-name:var(--font-family-h3)] text-[length:var(--font-size-h3)] text-[var(--accent-primary)] font-[number:var(--font-weight-h3)] mb-2">
              No Specimens Discovered
            </h3>
            <p className="font-[family-name:var(--font-family-body)] text-[length:var(--font-size-body)] text-[var(--text-secondary)] max-w-sm mx-auto">
              No fruit in our 60-specimen encyclopedia matches “{searchQuery}” in category “{selectedCategory}”.
            </p>
            <button 
              type="button"
              onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
              className="mt-5 px-5 py-2 rounded-full border border-[var(--border-color)] text-[length:var(--font-size-caption)] text-[var(--text-primary)] bg-[var(--background-surface)] hover:bg-[var(--border-color)]/15 font-[family-name:var(--font-family-button)] uppercase tracking-wider transition-colors shadow-xs"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5">
            {filteredFruits.map(fruit => {
              const isSelected = selectedFruits.includes(fruit.id);
              const isMaxSelected = selectedFruits.length >= 4 && !isSelected;

              return (
                <button 
                  key={fruit.id}
                  type="button"
                  onClick={() => toggleFruit(fruit.id)}
                  aria-pressed={isSelected}
                  disabled={isMaxSelected}
                  className={`group relative flex flex-col items-center p-3 sm:p-4 rounded-xl cursor-pointer transition-all duration-300 border text-center ${
                    isSelected 
                      ? 'border-[var(--accent-tertiary)] bg-[var(--background-surface)] shadow-[0_6px_20px_rgba(107,30,46,0.14)] ring-2 ring-[var(--accent-tertiary)]/20 scale-[1.02]' 
                      : isMaxSelected 
                        ? 'border-transparent bg-[var(--background-surface)]/50 opacity-45 cursor-not-allowed'
                        : 'border-[var(--border-color)]/25 hover:border-[var(--border-color)] bg-[var(--background-surface)] hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  {/* Selection Checkmark Badge */}
                  {isSelected && (
                    <div className="absolute top-2.5 right-2.5 z-20 bg-[var(--accent-tertiary)] text-[var(--text-inverse)] rounded-full p-1 shadow-sm">
                      <Check size={14} strokeWidth={3} />
                    </div>
                  )}

                  {/* Botanical Illustration Frame */}
                  <div className="my-1.5 transition-transform duration-300 group-hover:scale-105">
                    <BotanicalFruitFrame emoji={fruit.emoji} size="md" highlighted={isSelected} />
                  </div>

                  {/* Fruit Name */}
                  <h2 className="mt-2.5 font-[family-name:var(--font-family-h3)] text-[length:var(--font-size-body-lg)] font-[number:var(--font-weight-h3)] text-[var(--text-primary)] leading-tight flex flex-col items-center">
                    <span>{fruit.name}</span>
                    <span className="font-[family-name:var(--font-family-caption)] text-[length:var(--font-size-caption)] text-[var(--text-secondary)] font-[number:var(--font-weight-caption)] mt-0.5">{fruit.nameZh}</span>
                  </h2>

                  {/* Category Tag */}
                  <span className="mt-1 text-[10px] font-[family-name:var(--font-family-caption)] uppercase tracking-wider text-[var(--text-secondary)] font-medium">
                    {fruit.category}
                  </span>

                  {/* Flavor Descriptor Chips */}
                  <div className="mt-2 pt-2 border-t border-[var(--border-color)]/15 w-full flex flex-wrap justify-center gap-1">
                    {fruit.flavorTags.slice(0, 2).map(tag => (
                      <span 
                        key={tag}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--background-app)]/70 text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)] italic"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating Bottom Tray (Sticky Selection Bar) */}
      <aside 
        aria-label="Selection Summary"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--background-surface)]/95 backdrop-blur-md border-t border-[var(--border-color)]/40 shadow-[0_-8px_30px_rgba(44,24,16,0.08)] pb-[calc(1rem+var(--safe-area-inset-bottom,0px))] pt-3.5 px-4 sm:px-6"
      >
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
          {/* Chosen 4 Slots */}
          <div className="flex items-center gap-3.5 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center -space-x-2">
              {Array.from({ length: 4 }).map((_, i) => {
                const fruit = selectedFruitObjects[i];
                return (
                  <div 
                    key={i} 
                    className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center text-xl sm:text-2xl shadow-xs ${
                      fruit 
                        ? 'border-[var(--accent-tertiary)] bg-[var(--background-surface)] scale-100 z-10' 
                        : 'border-dashed border-[var(--border-color)]/60 bg-[var(--background-app)]/50 scale-95 opacity-60'
                    }`}
                    style={{ zIndex: fruit ? 10 + i : 4 - i }}
                    title={fruit ? fruit.name : `Slot ${i + 1}`}
                  >
                    {fruit ? (
                      fruit.emoji
                    ) : (
                      <span className="font-[family-name:var(--font-family-button)] text-[length:var(--font-size-caption)] text-[var(--text-secondary)] italic">
                        {['I', 'II', 'III', 'IV'][i]}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-[family-name:var(--font-family-h2)] text-[length:var(--font-size-h2)] font-[number:var(--font-weight-h2)] text-[var(--accent-primary)] leading-none">
                  {selectedFruits.length} / 4
                </span>
                {selectedFruits.length === 4 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] font-semibold uppercase tracking-wider font-[family-name:var(--font-family-caption)]">
                    Ready
                  </span>
                )}
              </div>
              <span className="font-[family-name:var(--font-family-caption)] text-[length:var(--font-size-caption)] text-[var(--text-secondary)] tracking-wide">
                {selectedFruits.length === 4 
                  ? 'All 4 seeds selected' 
                  : `Select ${4 - selectedFruits.length} more fruit${4 - selectedFruits.length > 1 ? 's' : ''}`}
              </span>
            </div>
          </div>

          {/* Confirm Action Button */}
          <button 
            type="button"
            onClick={handleConfirm}
            disabled={selectedFruits.length !== 4}
            className={`w-full sm:w-auto px-8 py-3 rounded-full font-[family-name:var(--font-family-button)] text-[length:var(--font-size-button)] font-[number:var(--font-weight-button)] tracking-[var(--letter-spacing-button)] transition-all duration-300 flex items-center justify-center gap-2 shadow-md ${
              selectedFruits.length === 4 
                ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90 hover:scale-[1.02] shadow-[0_4px_16px_rgba(45,80,22,0.3)] cursor-pointer' 
                : 'bg-[var(--border-color)]/20 text-[var(--text-primary)]/40 border border-[var(--border-color)]/20 cursor-not-allowed shadow-none'
            }`}
          >
            <span>Confirm & Discover • 确认并探索</span>
            <Sparkles size={16} className={selectedFruits.length === 4 ? 'animate-pulse' : 'opacity-40'} />
          </button>
        </div>
      </aside>
    </div>
  );
}
