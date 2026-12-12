import assert from 'node:assert/strict';
import { useSessionStore, ComparisonChoice } from '../src/stores/sessionStore';
import { fruitMap, fruitsData } from '../src/stores/fruitsData';

const store = () => useSessionStore.getState();

function reset() {
  store().startOver();
}

function selectAndConfirm(ids: string[]) {
  reset();
  for (const id of ids) store().toggleFruit(id);
  store().confirmSelection();
}

function walk(seedIds: string[], pattern: ComparisonChoice[], maxSteps = 60) {
  selectAndConfirm(seedIds);
  let steps = 0;
  while (!store().isFinished && steps < maxSteps) {
    const st = store();
    assert(st.currentPair, 'currentPair should exist before a choice');
    const [a, b] = st.currentPair;
    assert.notEqual(a, b, 'currentPair must contain two different fruits');
    assert(st.candidatePool.includes(a), 'pair A must be in candidatePool');
    assert(st.candidatePool.includes(b), 'pair B must be in candidatePool');
    const key = [a, b].sort().join('::');
    assert(!st.seenPairs.includes(key), 'currentPair must not repeat a seen pair');

    st.recordChoice(pattern[steps % pattern.length]);
    steps += 1;
  }
  return { steps, state: store() };
}

function validateFinished(state: ReturnType<typeof store>) {
  assert(state.isFinished, 'game should be finished');
  assert(state.comparisons.length <= 36, 'total rounds must not exceed 36');
  assert(state.validComparisonsCount <= 24, 'valid comparisons must not exceed 24');
  assert(state.currentPair === null, 'currentPair should be cleared after finish');
  assert(state.winningFruit, 'winner should be set');
  assert(state.candidatePool.includes(state.winningFruit!), 'winner must be in pool');

  const eligible = state.candidatePool.filter((id) => {
    const s = state.fruitStats[id];
    return s && (s.wins > 0 || s.ties > 0);
  });
  if (eligible.length > 0) {
    assert(eligible.includes(state.winningFruit!), 'winner must be a fruit the user chose');
  }

  for (const id of state.candidatePool) {
    const s = state.fruitStats[id];
    assert(s && Number.isFinite(s.rating), `rating for ${id} must be finite`);
    assert(s.uncertainty >= 50, `uncertainty for ${id} must be >= 50`);
  }
}

// 1) 多种子组合 + 多种选择模式
const patterns: ComparisonChoice[][] = [
  ['A'],
  ['B'],
  ['A', 'B'],
  ['A', 'Both', 'B', 'Neither'],
  ['Skip', 'A', 'B', 'Both', 'Neither'],
];
const seedSets = [
  ['apple', 'pear', 'peach', 'grape'],
  ['banana', 'mango', 'orange', 'strawberry'],
  ['watermelon', 'durian', 'kiwi', 'lemon'],
];
for (const seeds of seedSets) {
  for (const pattern of patterns) {
    const { steps, state } = walk(seeds, pattern);
    assert(steps > 0, 'should take at least one step');
    validateFinished(state);
    const nonSkip = state.comparisons.filter((c) => c.choice !== 'Skip').length;
    assert.equal(state.validComparisonsCount, nonSkip, 'valid count must match non-skip records');
  }
}
console.log('PASS: core run invariants');

// 2) Skip 不增加 valid，但增加总轮次
reset();
selectAndConfirm(seedSets[0]);
const before = store();
const firstPair = before.currentPair!;
before.recordChoice('Skip');
const after = store();
assert.equal(after.validComparisonsCount, 0, 'Skip must not increase valid count');
assert.equal(after.comparisons.length, 1, 'Skip must add a comparison record');
assert(after.seenPairs.includes([...firstPair].sort().join('::')), 'Skip pair should be marked seen');
console.log('PASS: skip behavior');

// 3) Both / Neither 计数正确
reset();
selectAndConfirm(seedSets[0]);
const p1 = store().currentPair!;
store().recordChoice('Both');
const s1 = store();
assert.equal(s1.validComparisonsCount, 1, 'Both is a valid comparison');
assert.equal(s1.fruitStats[p1[0]].ties, 1, 'A tie count');
assert.equal(s1.fruitStats[p1[1]].ties, 1, 'B tie count');

const p2 = store().currentPair!;
store().recordChoice('Neither');
const s2 = store();
assert.equal(s2.validComparisonsCount, 2, 'Neither is a valid comparison');
assert.equal(s2.fruitStats[p2[0]].neitherCount, 1, 'A neither count');
assert.equal(s2.fruitStats[p2[1]].neitherCount, 1, 'B neither count');
console.log('PASS: both/neither counts');

// 4) 无效/重复种子不应创建非法候选池
reset();
useSessionStore.setState({ selectedFruits: ['not-a-fruit', 'also-not', 'nope', 'missing'] });
store().confirmSelection();
assert.equal(store().candidatePool.length, 0, 'invalid seeds must not create a pool');
assert.equal(store().savedStep, 'landing', 'invalid seeds must leave user on landing');

reset();
useSessionStore.setState({ selectedFruits: ['apple', 'apple', 'pear', 'peach'] });
store().confirmSelection();
assert.equal(store().candidatePool.length, 0, 'duplicate seeds must not create a pool');
console.log('PASS: invalid/duplicate seed guard');

// 5) 候选池不足 2 个时应结束，而不是静默卡住
reset();
useSessionStore.setState({
  selectedFruits: ['apple', 'pear', 'peach', 'grape'],
  candidatePool: ['apple'],
  fruitStats: {
    apple: { id: 'apple', rating: 1000, uncertainty: 350, wins: 0, losses: 0, ties: 0, neitherCount: 0, comparisons: 0, skippedCount: 0, discoverySource: 'Initial Selection' },
  },
  currentPair: null,
  validComparisonsCount: 0,
  isFinished: false,
  savedStep: 'compare',
});
store().nextRound();
assert.equal(store().isFinished, true, 'pool < 2 should finish');
assert.equal(store().savedStep, 'reveal', 'pool < 2 should move to reveal');
console.log('PASS: small pool guard');

// 6) 没有任何 wins/ties 时，冠军应从“实际比较过”的水果中选，而不是未上场的水果
reset();
useSessionStore.setState({
  selectedFruits: ['apple', 'pear', 'peach', 'grape'],
  candidatePool: ['apple', 'pear'],
  fruitStats: {
    apple: { id: 'apple', rating: 995, uncertainty: 300, wins: 0, losses: 0, ties: 0, neitherCount: 1, comparisons: 1, skippedCount: 0, discoverySource: 'Initial Selection' },
    pear: { id: 'pear', rating: 1000, uncertainty: 350, wins: 0, losses: 0, ties: 0, neitherCount: 0, comparisons: 0, skippedCount: 0, discoverySource: 'Initial Selection' },
  },
  currentPair: null,
  validComparisonsCount: 1,
  isFinished: false,
  savedStep: 'compare',
});
store().finishGame();
assert.equal(store().winningFruit, 'apple', 'winner must be a fruit that actually appeared');
assert.equal(store().provisionalResult, true, 'no eligible winner should be provisional');
console.log('PASS: no-eligible fallback');

// 7) 多轮随机种子压力测试（确定性伪随机）
let seed = 42;
const rand = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};
const allIds = fruitsData.map((f) => f.id);
const choices: ComparisonChoice[] = ['A', 'B', 'Both', 'Neither', 'Skip'];
for (let run = 0; run < 120; run += 1) {
  const seeds = [...allIds].sort(() => rand() - 0.5).slice(0, 4);
  const pattern = Array.from({ length: 8 }, () => choices[Math.floor(rand() * choices.length)]);
  const { state } = walk(seeds, pattern, 80);
  validateFinished(state);
}
console.log('PASS: 120 randomized runs');

console.log('ALL ALGORITHM TESTS PASSED');
