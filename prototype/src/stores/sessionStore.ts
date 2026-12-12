import { create } from 'zustand';
import { setLocalData, getLocalData, removeLocalData } from '@/core/minitool';
import { Fruit, fruitsData, fruitMap, PERSONALITY_DISCLAIMER_ZH, PERSONALITY_DISCLAIMER_EN } from './fruitsData';

export type ComparisonChoice = 'A' | 'B' | 'Both' | 'Neither' | 'Skip';

export interface FruitStats {
  id: string;
  rating: number; // Bradley-Terry / Elo preference rating
  uncertainty: number; // Glicko-style confidence parameter
  wins: number;
  losses: number;
  ties: number;
  neitherCount: number;
  comparisons: number;
  skippedCount: number;
  discoverySource: string; // Strategy name or 'Initial Selection'
}

export interface ComparisonRecord {
  round: number;
  pair: [string, string];
  choice: ComparisonChoice;
  timestamp: number;
}

export interface StrategyBreakdown {
  strategy: string;
  weight: string;
  count: number;
  fruits: Fruit[];
}

export interface UserPersonalResult {
  champion: Fruit;
  stats: FruitStats;
  runnerUp: { fruit: Fruit; stats: FruitStats } | null;
  unexpectedDiscovery: boolean;
  discoverySource: string;
  matchRationaleZh: string;
  matchRationaleEn: string;
  preferenceSignalsZh: string[];
  preferenceSignalsEn: string[];
  totalValidComparisons: number;
  disclaimerZh: string;
  disclaimerEn: string;
}

export interface SessionState {
  hasSavedSession: boolean;
  savedStep: 'landing' | 'select_fruits' | 'discover' | 'compare' | 'reveal' | 'card';
  setStep: (step: SessionState['savedStep']) => void;
  selectedFruits: string[]; // exactly 4 fruit IDs
  candidatePool: string[]; // 20 fruit IDs (4 seed + 16 discovered)
  discoverySources: Record<string, string>; // fruitId -> discovery strategy
  fruitStats: Record<string, FruitStats>;
  comparisons: ComparisonRecord[];
  seenPairs: string[]; // Set of canonical pair keys
  currentPair: [string, string] | null;
  validComparisonsCount: number;
  isFinished: boolean;
  provisionalResult: boolean;
  winningFruit: string | null;

  // Actions
  toggleFruit: (id: string) => void;
  clearSelection: () => void;
  confirmSelection: () => void;
  setSavedStep: (step: SessionState['savedStep']) => void;
  recordChoice: (choice: ComparisonChoice) => void;
  nextRound: () => void;
  finishGame: () => void;
  startOver: () => void;

  // Selectors / Helpers
  getTopFruits: (limit?: number) => Array<{ fruit: Fruit; stats: FruitStats }>;
  getDiscoveryBreakdown: () => StrategyBreakdown[];
  getWinningFruitData: () => { fruit: Fruit; stats: FruitStats } | null;
  getUserPersonalResult: () => UserPersonalResult | null;
}

const STORAGE_KEY = 'fruit-atlas-session';
const SCHEMA_VERSION = 1;

const buildPersistedPayload = (state: SessionState) => ({
  schemaVersion: SCHEMA_VERSION,
  hasSavedSession: state.hasSavedSession,
  savedStep: state.savedStep,
  selectedFruits: state.selectedFruits,
  candidatePool: state.candidatePool,
  discoverySources: state.discoverySources,
  fruitStats: state.fruitStats,
  comparisons: state.comparisons,
  seenPairs: state.seenPairs,
  currentPair: state.currentPair,
  validComparisonsCount: state.validComparisonsCount,
  isFinished: state.isFinished,
  provisionalResult: state.provisionalResult,
  winningFruit: state.winningFruit,
});

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPayload: ReturnType<typeof buildPersistedPayload> | null = null;

const flushPersistedState = () => {
  if (!pendingPayload) return;
  const payload = pendingPayload;
  pendingPayload = null;
  void setLocalData(STORAGE_KEY, payload);
};

// 使用平台本地缓存（window.xhs.miniTool），做轻量防抖，避免高频写入。
const savePersistedState = (state: SessionState) => {
  pendingPayload = buildPersistedPayload(state);
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushPersistedState();
  }, 150);
};

const clearPersistedStorage = () => {
  pendingPayload = null;
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  void removeLocalData(STORAGE_KEY);
};

const loadPersistedState = async (): Promise<Partial<SessionState> | null> => {
  const { ok, value } = await getLocalData(STORAGE_KEY);
  if (!ok || !value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  // Discard saves from an incompatible schema instead of producing NaN
  if (data.schemaVersion !== SCHEMA_VERSION) {
    void removeLocalData(STORAGE_KEY);
    return null;
  }
  return data as Partial<SessionState>;
};

export const useSessionStore = create<SessionState>((set, get) => {
  const initialState: SessionState = {
    hasSavedSession: false,
    savedStep: 'landing',
    selectedFruits: [],
    candidatePool: [],
    discoverySources: {},
    fruitStats: {},
    comparisons: [],
    seenPairs: [],
    currentPair: null,
    validComparisonsCount: 0,
    isFinished: false,
    provisionalResult: false,
    winningFruit: null,

    toggleFruit: (id: string) => {
      const { selectedFruits } = get();
      if (selectedFruits.includes(id)) {
        const next = selectedFruits.filter((f) => f !== id);
        set({ selectedFruits: next });
      } else if (selectedFruits.length < 4) {
        const next = [...selectedFruits, id];
        set({ selectedFruits: next });
      }
    },

    clearSelection: () => {
      set({ selectedFruits: [] });
    },

    setSavedStep: (step) => {
      set({ savedStep: step });
      savePersistedState(get());
    },

    setStep: (step) => {
      set({ savedStep: step });
      savePersistedState(get());
    },

    confirmSelection: () => {
      const { selectedFruits } = get();
      // 必须正好 4 个、互不重复、且都是真实水果，避免持久化/URL 注入脏数据。
      if (
        selectedFruits.length !== 4 ||
        new Set(selectedFruits).size !== 4 ||
        selectedFruits.some((id) => !fruitMap[id])
      ) {
        return;
      }

      const seedFruits = selectedFruits.map((id) => fruitMap[id]).filter(Boolean);
      const pool = new Set<string>(selectedFruits);
      const discoverySources: Record<string, string> = {};
      selectedFruits.forEach((id) => {
        discoverySources[id] = 'Initial Selection';
      });

      // Target allocation of 16 discovered fruits:
      // Similarity 25% (~4 fruits)
      // Flavor 20% (~3 fruits)
      // Texture 15% (~3 fruits)
      // Visual 10% (~2 fruits)
      // Season & Context 10% (~2 fruits)
      // Serendipity 20% (~2 fruits)
      // Total = 4 + 3 + 3 + 2 + 2 + 2 = 16 discovered + 4 seed = 20 candidates

      const seedCategories = new Set(seedFruits.map((f) => f.category));
      const seedFlavors = new Set(seedFruits.flatMap((f) => f.flavorTags));
      const seedTextures = new Set(seedFruits.flatMap((f) => f.textureTags));
      const seedColors = new Set(seedFruits.map((f) => f.color));
      const seedSeasons = new Set(seedFruits.map((f) => f.season));
      const seedContexts = new Set(seedFruits.flatMap((f) => f.contextTags));
      const seedVibes = new Set(seedFruits.flatMap((f) => f.vibeTags));

      const pickCandidates = (
        strategyName: string,
        quota: number,
        scoreFn: (f: Fruit) => number,
        filterFn?: (f: Fruit) => boolean
      ) => {
        const candidates = fruitsData
          .filter((f) => !pool.has(f.id) && (filterFn ? filterFn(f) : true))
          .map((f) => ({ fruit: f, score: scoreFn(f) }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score);

        let picked = 0;
        for (const item of candidates) {
          if (picked >= quota) break;
          pool.add(item.fruit.id);
          discoverySources[item.fruit.id] = strategyName;
          picked++;
        }
      };

      // 1. Similarity Strategy (25% -> 5 fruits)
      pickCandidates('Similarity', 5, (f) => {
        let score = 0;
        if (seedCategories.has(f.category)) score += 3;
        if (f.relatedFruitIds.some((r) => selectedFruits.includes(r))) score += 2;
        return score;
      });

      // 2. Flavor Strategy (20% -> 3 fruits)
      pickCandidates('Flavor Profile', 3, (f) => {
        return f.flavorTags.filter((t) => seedFlavors.has(t)).length;
      });

      // 3. Texture Strategy (15% -> 3 fruits)
      // Require at least 2 shared texture tags, not just 1.
      pickCandidates('Texture Affinity', 3, (f) => {
        const shared = f.textureTags.filter((t) => seedTextures.has(t)).length;
        return shared >= 2 ? shared : 0;
      });

      // 4. Visual Strategy (10% -> 2 fruits)
      pickCandidates('Visual Harmony', 2, (f) => {
        let score = 0;
        if (seedColors.has(f.color)) score += 3;
        score += f.vibeTags.filter((v) => seedVibes.has(v)).length;
        return score;
      });

      // 5. Season & Context Strategy (10% -> 2 fruits)
      // Require a shared season AND a shared context tag.
      pickCandidates('Seasonal Context', 2, (f) => {
        const seasonMatch = seedSeasons.has(f.season) ? 1 : 0;
        const contextMatch = f.contextTags.filter((c) => seedContexts.has(c)).length;
        return seasonMatch + contextMatch >= 2 ? seasonMatch + contextMatch : 0;
      });

      // 6. Serendipity Strategy (10% -> 1 fruit)
      // Narrowed: prefer a different category that still shares a flavor or
      // texture trait, instead of excluding the seed category entirely.
      pickCandidates(
        'Serendipity',
        1,
        (f) => {
          let score = 1;
          score += f.vibeTags.filter((v) => seedVibes.has(v)).length;
          score += f.flavorTags.filter((t) => seedFlavors.has(t)).length * 2;
          return score;
        },
        (f) =>
          !seedCategories.has(f.category) &&
          (f.flavorTags.some((t) => seedFlavors.has(t)) ||
            f.textureTags.some((t) => seedTextures.has(t)))
      );

      // Deterministic fallback: fill by multi-dimensional similarity to the
      // user's seeds, never randomly. Category match weighs most, then flavor,
      // then texture, then vibe.
      if (pool.size < 20) {
        const remaining = fruitsData
          .filter((f) => !pool.has(f.id))
          .map((f) => ({
            fruit: f,
            score:
              (seedCategories.has(f.category) ? 3 : 0) +
              f.flavorTags.filter((t) => seedFlavors.has(t)).length * 2 +
              f.textureTags.filter((t) => seedTextures.has(t)).length +
              f.vibeTags.filter((v) => seedVibes.has(v)).length,
          }))
          .sort((a, b) => b.score - a.score || a.fruit.id.localeCompare(b.fruit.id));
        for (const item of remaining) {
          if (pool.size >= 20) break;
          pool.add(item.fruit.id);
          discoverySources[item.fruit.id] = 'Similarity';
        }
      }

      const candidateList = Array.from(pool);

      // Fair baseline ranking: ALL candidates start at EQUAL 1000 rating & 350 uncertainty
      const initialStats: Record<string, FruitStats> = {};
      candidateList.forEach((id) => {
        initialStats[id] = {
          id,
          rating: 1000,
          uncertainty: 350,
          wins: 0,
          losses: 0,
          ties: 0,
          neitherCount: 0,
          comparisons: 0,
          skippedCount: 0,
          discoverySource: discoverySources[id] || 'Discovered',
        };
      });

      const nextState: Partial<SessionState> = {
        selectedFruits,
        candidatePool: candidateList,
        discoverySources,
        fruitStats: initialStats,
        comparisons: [],
        seenPairs: [],
        currentPair: null,
        validComparisonsCount: 0,
        isFinished: false,
        provisionalResult: false,
        winningFruit: null,
        hasSavedSession: true,
        savedStep: 'discover',
      };

      set(nextState as SessionState);
      savePersistedState(get());
      get().nextRound();
    },

    nextRound: () => {
      const {
        candidatePool,
        fruitStats,
        validComparisonsCount,
        seenPairs,
        currentPair: prevPair,
      } = get();

      if (candidatePool.length < 2) {
        get().finishGame();
        return;
      }

      // Stopping Condition 0: Absolute total-round ceiling.
      // Skip does not increment validComparisonsCount, so without this a user
      // who skips repeatedly could loop far past the intended length.
      const totalRounds = get().comparisons.length;
      if (totalRounds >= 36) {
        get().finishGame();
        return;
      }
      
      // Stopping Condition 1: Absolute ceiling of 24 valid comparisons
      if (validComparisonsCount >= 24) {
        get().finishGame();
        return;
      }

      // Stopping Condition 2: Min 12, typically 12-20 valid comparisons.
      // Uses confidence intervals instead of a fixed rating gap, because the
      // Elo K-factor (up to 48) can open 40+ points in a single match — a fixed
      // 80-point threshold would stop too early on thin evidence.
      if (validComparisonsCount >= 12) {
        const sorted = [...candidatePool].sort(
          (a, b) => (fruitStats[b]?.rating || 0) - (fruitStats[a]?.rating || 0)
        );
        const leader = sorted[0];
        const runnerUp = sorted[1];
        const leaderStats = fruitStats[leader];
        const runnerUpStats = fruitStats[runnerUp];

        if (leaderStats && runnerUpStats) {
          const diff = leaderStats.rating - runnerUpStats.rating;
          const leaderGames = leaderStats.comparisons || 0;
          // Standard error approximated as uncertainty / 2
          const combinedSe = (leaderStats.uncertainty + runnerUpStats.uncertainty) / 4;

          // Statistically separable: gap exceeds combined standard error,
          // leader has played enough matches, and we are past the minimum.
          const isSeparable = diff > combinedSe && leaderGames >= 3;

          if (validComparisonsCount >= 20 || (isSeparable && validComparisonsCount >= 14)) {
            get().finishGame();
            return;
          }
        }
      }
      
      const { comparisons, selectedFruits } = get();
      
      // Seed coverage guarantee: in the first 8 rounds, any seed fruit that
      // has not yet appeared gets priority. This ensures the user's own
      // selections are always actually tested, regardless of scoring.
      const seedCoveragePair = (() => {
        if (validComparisonsCount >= 8) return null;
        // Fall back to the first 4 pool entries if selectedFruits is missing,
        // because confirmSelection always seeds the pool with them first.
        const seeds = selectedFruits.length === 4
          ? selectedFruits
          : candidatePool.slice(0, 4);
        const uncovered = seeds.filter(
          (id) => (fruitStats[id]?.comparisons || 0) === 0
        );
        if (uncovered.length === 0) return null;
        const seedId = uncovered[0];
        // Pair with the most relevant partner: prefer same category, then
        // shared flavor, then shared texture. Uncertainty is useless here
        // because all candidates start at an identical 350.
        const seedFruit = fruitMap[seedId];
        const seedCats = new Set(seeds.map((id) => fruitMap[id]?.category).filter(Boolean));
        const seedFlav = new Set(seeds.flatMap((id) => fruitMap[id]?.flavorTags || []));
        const seedTex = new Set(seeds.flatMap((id) => fruitMap[id]?.textureTags || []));

        const partners = candidatePool
          .filter((id) => id !== seedId)
          .filter((id) => !seenPairs.includes([seedId, id].sort().join('::')))
          .map((id) => {
            const f = fruitMap[id];
            let relevance = 0;
            if (f && seedCats.has(f.category)) relevance += 3;
            if (f) relevance += f.flavorTags.filter((t) => seedFlav.has(t)).length * 2;
            if (f) relevance += f.textureTags.filter((t) => seedTex.has(t)).length;
            return { id, relevance };
          })
          .sort((a, b) => b.relevance - a.relevance || a.id.localeCompare(b.id))
          .map((item) => item.id);
        if (partners.length === 0) return null;
        return [seedId, partners[0]] as [string, string];
      })();

      if (seedCoveragePair) {
        const [sa, sb] = seedCoveragePair;
        const ra = fruitStats[sa]?.rating ?? 1000;
        const rb = fruitStats[sb]?.rating ?? 1000;
        const ordered: [string, string] =
          ra > rb || (ra === rb && sa < sb) ? [sa, sb] : [sb, sa];
        set({ currentPair: ordered, savedStep: 'compare' });
        savePersistedState(get());
        return;
      }
      
      // Adaptive Pair Selection:
      type ScoredPair = { pair: [string, string]; score: number };
      const availablePairs: ScoredPair[] = [];

      // Count how often the user actually chose each fruit
      const chosenCount: Record<string, number> = {};
      comparisons.forEach((c) => {
        if (c.choice === 'A') chosenCount[c.pair[0]] = (chosenCount[c.pair[0]] || 0) + 1;
        else if (c.choice === 'B') chosenCount[c.pair[1]] = (chosenCount[c.pair[1]] || 0) + 1;
      });

      for (let i = 0; i < candidatePool.length; i++) {
        for (let j = i + 1; j < candidatePool.length; j++) {
          const idA = candidatePool[i];
          const idB = candidatePool[j];
          const pairKey = [idA, idB].sort().join('::');

          if (seenPairs.includes(pairKey)) continue;

          const statsA = fruitStats[idA] || { rating: 1000, uncertainty: 350, comparisons: 0 };
          const statsB = fruitStats[idB] || { rating: 1000, uncertainty: 350, comparisons: 0 };

          // Factors:
          // 1. Exploration value
          const explorationBonus =
            (1 / (1 + statsA.comparisons) + 1 / (1 + statsB.comparisons)) * 40;

          // 2. Ranking uncertainty
          const uncertaintyBonus = ((statsA.uncertainty + statsB.uncertainty) / 700) * 30;

          // 3. Competitive potential (no rating-based self-reinforcement)
          let competitiveBonus = 0;
          if (validComparisonsCount >= 6) {
            const ratingDiff = Math.abs(statsA.rating - statsB.rating);
            competitiveBonus = Math.max(0, 30 - ratingDiff / 10);
          }

          // 4. Consecutive repetition penalty
          let recencyPenalty = 0;
          if (prevPair && (prevPair.includes(idA) || prevPair.includes(idB))) {
            recencyPenalty = -25;
          }

          // 5. User preference signal: decays over rounds so late-stage
          //    selection is driven by uncertainty, not by past choices.
          let preferenceBonus = 0;
          const seedA = selectedFruits.includes(idA) ? 1 : 0;
          const seedB = selectedFruits.includes(idB) ? 1 : 0;
          const decay = Math.max(0, 1 - validComparisonsCount / 24);
          preferenceBonus += (seedA + seedB) * 16 * decay;
          preferenceBonus += Math.min(20, ((chosenCount[idA] || 0) + (chosenCount[idB] || 0)) * 6) * decay;

          const score = explorationBonus + uncertaintyBonus + competitiveBonus + recencyPenalty + preferenceBonus;
          availablePairs.push({ pair: [idA, idB], score });
        }
      }

      if (availablePairs.length === 0) {
        get().finishGame();
        return;
      }

      availablePairs.sort((a, b) => b.score - a.score);
      const chosen = availablePairs[0].pair;
      // Deterministic ordering: higher-rated fruit on the left, id as tiebreak
      const ratingA = fruitStats[chosen[0]]?.rating ?? 1000;
      const ratingB = fruitStats[chosen[1]]?.rating ?? 1000;
      const finalPair: [string, string] =
        ratingA > ratingB || (ratingA === ratingB && chosen[0] < chosen[1])
          ? [chosen[0], chosen[1]]
          : [chosen[1], chosen[0]];

      set({ currentPair: finalPair, savedStep: 'compare' });
      savePersistedState(get());
    },

    recordChoice: (choice: ComparisonChoice) => {
      const {
        currentPair,
        fruitStats,
        comparisons,
        validComparisonsCount,
        seenPairs,
      } = get();

      if (!currentPair) return;
      const [idA, idB] = currentPair;
      const pairKey = [idA, idB].sort().join('::');
      const nextSeenPairs = seenPairs.includes(pairKey) ? seenPairs : [...seenPairs, pairKey];

      const statsA = { ...(fruitStats[idA] || { id: idA, rating: 1000, uncertainty: 350, wins: 0, losses: 0, ties: 0, neitherCount: 0, comparisons: 0, skippedCount: 0, discoverySource: '' }) };
      const statsB = { ...(fruitStats[idB] || { id: idB, rating: 1000, uncertainty: 350, wins: 0, losses: 0, ties: 0, neitherCount: 0, comparisons: 0, skippedCount: 0, discoverySource: '' }) };

      let nextValidCount = validComparisonsCount;

      if (choice === 'Skip') {
        statsA.skippedCount += 1;
        statsB.skippedCount += 1;
      } else {
        nextValidCount += 1;
        statsA.comparisons += 1;
        statsB.comparisons += 1;

        const expectedA = 1 / (1 + Math.pow(10, (statsB.rating - statsA.rating) / 400));
        const expectedB = 1 / (1 + Math.pow(10, (statsA.rating - statsB.rating) / 400));

        const kA = Math.max(16, Math.min(48, Math.round(statsA.uncertainty / 8)));
        const kB = Math.max(16, Math.min(48, Math.round(statsB.uncertainty / 8)));

        if (choice === 'A') {
          statsA.wins += 1;
          statsB.losses += 1;
          statsA.rating = Math.round(statsA.rating + kA * (1 - expectedA));
          statsB.rating = Math.round(statsB.rating + kB * (0 - expectedB));
          statsA.uncertainty = Math.max(50, Math.round(statsA.uncertainty * 0.86));
          statsB.uncertainty = Math.max(50, Math.round(statsB.uncertainty * 0.86));
        } else if (choice === 'B') {
          statsA.losses += 1;
          statsB.wins += 1;
          statsA.rating = Math.round(statsA.rating + kA * (0 - expectedA));
          statsB.rating = Math.round(statsB.rating + kB * (1 - expectedB));
          statsA.uncertainty = Math.max(50, Math.round(statsA.uncertainty * 0.86));
          statsB.uncertainty = Math.max(50, Math.round(statsB.uncertainty * 0.86));
        } else if (choice === 'Both') {
          statsA.ties += 1;
          statsB.ties += 1;
          statsA.rating = Math.round(statsA.rating + kA * (0.5 - expectedA));
          statsB.rating = Math.round(statsB.rating + kB * (0.5 - expectedB));
          statsA.uncertainty = Math.max(50, Math.round(statsA.uncertainty * 0.88));
          statsB.uncertainty = Math.max(50, Math.round(statsB.uncertainty * 0.88));
         } else if (choice === 'Neither') {
          statsA.neitherCount += 1;
          statsB.neitherCount += 1;
          // Model "Neither" as both fruits losing to a virtual neutral baseline.
          // This keeps the penalty proportional to each fruit's current rating
          // and still creates no relative ranking between A and B.
          const VIRTUAL_BASELINE = 1200;
          const expectedAvsBaseline = 1 / (1 + Math.pow(10, (VIRTUAL_BASELINE - statsA.rating) / 400));
          const expectedBvsBaseline = 1 / (1 + Math.pow(10, (VIRTUAL_BASELINE - statsB.rating) / 400));
          statsA.rating = Math.round(statsA.rating + kA * (0 - expectedAvsBaseline));
          statsB.rating = Math.round(statsB.rating + kB * (0 - expectedBvsBaseline));
          statsA.uncertainty = Math.max(50, Math.round(statsA.uncertainty * 0.92));
          statsB.uncertainty = Math.max(50, Math.round(statsB.uncertainty * 0.92));
        }
      }

      const nextFruitStats = {
        ...fruitStats,
        [idA]: statsA,
        [idB]: statsB,
      };

      const record: ComparisonRecord = {
        round: comparisons.length + 1,
        pair: currentPair,
        choice,
        timestamp: Date.now(),
      };

      // 保留 currentPair 供 nextRound 计算“上一轮重复惩罚”，
      // nextRound 会同步替换成新的一对或清空（finishGame）。
      set({
        fruitStats: nextFruitStats,
        comparisons: [...comparisons, record],
        validComparisonsCount: nextValidCount,
        seenPairs: nextSeenPairs,
      });

      savePersistedState(get());
      get().nextRound();
    },

    finishGame: () => {
      const { candidatePool, fruitStats, validComparisonsCount } = get();
      const sorted = [...candidatePool].sort(
        (a, b) =>
          (fruitStats[b]?.rating || 0) - (fruitStats[a]?.rating || 0) ||
          a.localeCompare(b)
      );

      // Champion must be a fruit the user actually chose (win or tie).
      // Fruits only ever skipped/neither'd cannot win.
      const eligible = sorted.filter((id) => {
        const s = fruitStats[id];
        return s && (s.wins > 0 || s.ties > 0);
      });
      // 如果没有任何“赢/平”，至少从实际比较过的水果里选，避免未上场的水果
      // 仅因初始 1000 分而成为冠军。
      const played = sorted.filter((id) => (fruitStats[id]?.comparisons || 0) > 0);
      const ranking = eligible.length > 0 ? eligible : played.length > 0 ? played : sorted;

      const topFruit = ranking[0] || null;
      const runnerUp = ranking[1] || null;
      const gap = topFruit && runnerUp ? (fruitStats[topFruit]?.rating || 0) - (fruitStats[runnerUp]?.rating || 0) : 100;
      const topStats = topFruit ? fruitStats[topFruit] : null;
      const runnerStats = runnerUp ? fruitStats[runnerUp] : null;
      const combinedSe = topStats && runnerStats
        ? (topStats.uncertainty + runnerStats.uncertainty) / 4
        : 0;
      const isProvisional =
        eligible.length === 0 ||
        validComparisonsCount < 14 ||
        gap <= combinedSe;

      set({
        isFinished: true,
        provisionalResult: isProvisional,
        winningFruit: topFruit,
        currentPair: null,
        savedStep: 'reveal',
      });

      savePersistedState(get());
    },

    startOver: () => {
      clearPersistedStorage();
      set({
        hasSavedSession: false,
        savedStep: 'landing',
        selectedFruits: [],
        candidatePool: [],
        discoverySources: {},
        fruitStats: {},
        comparisons: [],
        seenPairs: [],
        currentPair: null,
        validComparisonsCount: 0,
        isFinished: false,
        provisionalResult: false,
        winningFruit: null,
      });
    },

    getTopFruits: (limit = 3) => {
      const { candidatePool, fruitStats } = get();
      return [...candidatePool]
        .map((id) => ({
          fruit: fruitMap[id],
          stats: fruitStats[id],
        }))
        .filter((item) => item.fruit && item.stats)
        .sort((a, b) => b.stats.rating - a.stats.rating)
        .slice(0, limit);
    },

    getDiscoveryBreakdown: () => {
      const { candidatePool, discoverySources } = get();
      const strategies: Array<{ name: string; weight: string }> = [
        { name: 'Initial Selection', weight: 'Seed' },
        { name: 'Similarity', weight: '30%' },
        { name: 'Flavor Profile', weight: '20%' },
        { name: 'Texture Affinity', weight: '15%' },
        { name: 'Visual Harmony', weight: '10%' },
        { name: 'Seasonal Context', weight: '10%' },
        { name: 'Serendipity', weight: '5%' },
      ];

      return strategies.map(({ name, weight }) => {
        const matchingIds = candidatePool.filter((id) => (discoverySources[id] || '') === name);
        return {
          strategy: name,
          weight,
          count: matchingIds.length,
          fruits: matchingIds.map((id) => fruitMap[id]).filter(Boolean),
        };
      });
    },

    getWinningFruitData: () => {
      const { winningFruit, candidatePool, fruitStats } = get();
      const winnerId =
        winningFruit ||
        [...candidatePool].sort(
          (a, b) => (fruitStats[b]?.rating || 0) - (fruitStats[a]?.rating || 0)
        )[0];

      if (!winnerId || !fruitMap[winnerId]) return null;
      return {
        fruit: fruitMap[winnerId],
        stats: fruitStats[winnerId] || {
          id: winnerId,
          rating: 1000,
          uncertainty: 350,
          wins: 0,
          losses: 0,
          ties: 0,
          neitherCount: 0,
          comparisons: 0,
          skippedCount: 0,
          discoverySource: 'Champion',
        },
      };
    },

    getUserPersonalResult: (): UserPersonalResult | null => {
      const { winningFruit, candidatePool, fruitStats, comparisons, selectedFruits, discoverySources, validComparisonsCount } = get();

      const sorted = [...candidatePool].sort(
        (a, b) =>
          (fruitStats[b]?.rating || 0) - (fruitStats[a]?.rating || 0) ||
          a.localeCompare(b)
      );

      // Mirror finishGame's eligibility rule so the card never shows a fruit
      // the user never actually chose.
      const eligible = sorted.filter((id) => {
        const s = fruitStats[id];
        return s && (s.wins > 0 || s.ties > 0);
      });
      const played = sorted.filter((id) => (fruitStats[id]?.comparisons || 0) > 0);
      const ranking = eligible.length > 0 ? eligible : played.length > 0 ? played : sorted;

      const winnerId = winningFruit || ranking[0];
      if (!winnerId || !fruitMap[winnerId]) return null;

      const champion = fruitMap[winnerId];
      const stats = fruitStats[winnerId] || {
        id: winnerId,
        rating: 1000,
        uncertainty: 350,
        wins: 0,
        losses: 0,
        ties: 0,
        neitherCount: 0,
        comparisons: 0,
        skippedCount: 0,
        discoverySource: discoverySources[winnerId] || 'Initial Selection',
      };

      const runnerUpId = ranking.find((id) => id !== winnerId);
      const runnerUpFruit = runnerUpId ? fruitMap[runnerUpId] : null;
      const runnerUp = runnerUpFruit
        ? {
            fruit: runnerUpFruit,
            stats: fruitStats[runnerUpId!] || {
              id: runnerUpId!,
              rating: 980,
              uncertainty: 350,
              wins: 0,
              losses: 0,
              ties: 0,
              neitherCount: 0,
              comparisons: 0,
              skippedCount: 0,
              discoverySource: discoverySources[runnerUpId!] || '',
            },
          }
        : null;

      const isUnexpectedDiscovery = Boolean(
        !selectedFruits.includes(winnerId) && discoverySources[winnerId] && discoverySources[winnerId] !== 'Initial Selection'
      );
      const discoverySource = discoverySources[winnerId] || (selectedFruits.includes(winnerId) ? 'Initial Selection' : 'Discovered');

      // Analyze user choices in comparisons
      const preferredFlavors: Record<string, number> = {};
      const preferredTextures: Record<string, number> = {};

      comparisons.forEach((comp) => {
        let chosenIds: string[] = [];
        if (comp.choice === 'A') chosenIds = [comp.pair[0]];
        else if (comp.choice === 'B') chosenIds = [comp.pair[1]];
        else if (comp.choice === 'Both') chosenIds = [comp.pair[0], comp.pair[1]];

        chosenIds.forEach((cid) => {
          const f = fruitMap[cid];
          if (f) {
            f.flavorTags.forEach((tag) => {
              preferredFlavors[tag] = (preferredFlavors[tag] || 0) + 1;
            });
            f.textureTags.forEach((tag) => {
              preferredTextures[tag] = (preferredTextures[tag] || 0) + 1;
            });
          }
        });
      });

      const topFlavors = Object.entries(preferredFlavors)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([k]) => k);
      const topTextures = Object.entries(preferredTextures)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([k]) => k);

      const topFlavorStr = topFlavors.length > 0 ? topFlavors.join('与') : champion.flavorTags.join('与');
      const topTextureStr = topTextures.length > 0 ? topTextures.join('与') : champion.textureTags.join('与');

      const runnerUpNameZh = runnerUpFruit ? (runnerUpFruit.nameZh || runnerUpFruit.name) : '其他候选';
      const runnerUpNameEn = runnerUpFruit ? runnerUpFruit.name : 'other contenders';

      // Dynamic match rationale synthesis
      let matchRationaleZh = '';
      let matchRationaleEn = '';

      if (isUnexpectedDiscovery) {
        matchRationaleZh = `在最初选定的四种果实之外，你并未止步于熟悉边界。在${validComparisonsCount}轮对决中，你对${topFlavorStr}风味及${topTextureStr}口感表现出强烈的天然偏好；尤其在与${runnerUpNameZh}的激烈角逐中，${champion.nameZh || champion.name}凭借独特的${champion.personalityKeywordsZh.join('、')}气质打动了你的味蕾直觉，成就了这场意料之外却正中下怀的绝妙相遇。`;
        matchRationaleEn = `Stepping beyond your initial four seeds, your comparison choices consistently favored ${topFlavorStr} profiles and ${topTextureStr} textures. Through ${validComparisonsCount} rounds, ${champion.name} triumphed over formidable contender ${runnerUpNameEn}, validating your exploratory palate with an unexpected yet undeniable soul match.`;
      } else {
        matchRationaleZh = `从最初的四颗种子到历经${validComparisonsCount}轮精微甄别，你对${champion.nameZh || champion.name}的偏好始终如一。面对${runnerUpNameZh}等诸多新奇对手的竞争，你依然坚定青睐${topFlavorStr}的层次感与${topTextureStr}的质感反馈。这绝非偶然的巧合，而是你味觉审美与性格审美品味的高度共振。`;
        matchRationaleEn = `From your very first selection through ${validComparisonsCount} rigorous head-to-head pairings, your affinity for ${champion.name} remained unwavering. Even against close rival ${runnerUpNameEn}, its signature balance of ${topFlavorStr} notes and ${topTextureStr} mouthfeel proved decisive, crowning it as your definitive botanical counterpart.`;
      }

      const preferenceSignalsZh: string[] = [
        `风味指向: 核心青睐 ${topFlavorStr} 维度，在多轮对比中表现出高度一致性`,
        `质感共鸣: 偏好 ${topTextureStr} 触感体验，追求丰富细腻的口感层次`,
        isUnexpectedDiscovery
          ? `探索印记: 敢于打破初始选择，在 ${discoverySource} 策略中发掘全新本命`
          : `笃定印记: 历经多重诱惑依然坚守初心，味觉审美高度专一且自洽`,
      ];

      const preferenceSignalsEn: string[] = [
        `Flavor Anchor: Decisive preference for ${topFlavorStr} notes across all rounds`,
        `Texture Harmony: Drawn to ${topTextureStr} mouthfeel and refined palate balance`,
        isUnexpectedDiscovery
          ? `Discovery Vector: Embraced new contenders discovered via ${discoverySource}`
          : `Loyalty Vector: Steadfast commitment to initial taste instincts under peer pressure`,
      ];

      return {
        champion,
        stats,
        runnerUp,
        unexpectedDiscovery: isUnexpectedDiscovery,
        discoverySource,
        matchRationaleZh,
        matchRationaleEn,
        preferenceSignalsZh,
        preferenceSignalsEn,
        totalValidComparisons: validComparisonsCount,
        disclaimerZh: PERSONALITY_DISCLAIMER_ZH,
        disclaimerEn: PERSONALITY_DISCLAIMER_EN,
      };
    },
  };

  return initialState;
});

// 异步从平台本地缓存恢复会话；仅在用户尚未开始新会话时应用，避免覆盖当前操作。
export const hydrateSession = async (): Promise<void> => {
  const persisted = await loadPersistedState();
  if (!persisted) return;

  const current = useSessionStore.getState();
  if (
    current.selectedFruits.length > 0 ||
    current.candidatePool.length > 0 ||
    current.savedStep !== 'landing'
  ) {
    return;
  }

  const selectedFruits = persisted.selectedFruits || [];
  useSessionStore.setState({
    hasSavedSession: Boolean(
      persisted.hasSavedSession &&
        selectedFruits.length === 4 &&
        (persisted.candidatePool?.length ?? 0) >= 2
    ),
    savedStep: persisted.savedStep || 'landing',
    selectedFruits,
    candidatePool: persisted.candidatePool || [],
    discoverySources: persisted.discoverySources || {},
    fruitStats: persisted.fruitStats || {},
    comparisons: persisted.comparisons || [],
    seenPairs: persisted.seenPairs || [],
    currentPair: persisted.currentPair || null,
    validComparisonsCount: persisted.validComparisonsCount || 0,
    isFinished: Boolean(persisted.isFinished),
    provisionalResult: Boolean(persisted.provisionalResult),
    winningFruit: persisted.winningFruit || null,
  });
};

void hydrateSession();
