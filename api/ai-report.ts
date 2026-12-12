import * as reportDataModule from './_data/report-data/index.js';

const reportData: any =
  (reportDataModule as any).default?.default ??
  (reportDataModule as any).default ??
  reportDataModule;

type Choice = 'A' | 'B' | 'Both' | 'Neither' | 'Skip';

type Payload = {
  championId?: string;
  runnerUpId?: string | null;
  selectedFruits?: string[];
  comparisons?: Array<{ round: number; pair: [string, string]; choice: Choice }>;
};

type Citation = {
  url: string;
  title?: string;
  author?: string;
  excerpt: string;
  role?: string;
  sourceFruit?: string;
};

type Claim = { text: string; quote: string; citationIds: number[]; roundRefs: number[] };
type Section = { title: string; body: string };
type Tension = { title: string; body: string; roundRefs: number[] };
type ShareCard = { title: string; subtitle: string; tags: string[] };

type Report = {
  version: 2;
  verdict: string;
  headline: string;
  summary: string;
  sections: Section[];
  tension: Tension;
  claims: Claim[];
  experiment: string;
  shareCard: ShareCard;
  citations: Citation[];
  caveat: string;
  takeaways: string[];
};

const AXES = [
  'sweet',
  'sour',
  'crisp',
  'soft',
  'juicy',
  'familiar',
  'novel',
  'social',
  'effort',
  'aesthetic',
  'bold',
  'seasonal',
  'playful',
  'warm',
] as const;
type Axis = (typeof AXES)[number];

const AXIS_INFO: Record<
  Axis,
  { label: string; high: string; low: string; shortHigh: string; shortLow: string }
> = {
  sweet: { label: '甜度偏好', high: '偏爱甜润饱满', low: '对甜度克制', shortHigh: '甜润优先', shortLow: '甜度设限' },
  sour: { label: '酸度接受', high: '享受酸感刺激', low: '回避尖锐酸感', shortHigh: '酸感探索', shortLow: '酸感设限' },
  crisp: { label: '脆感需求', high: '需要爽脆反馈', low: '偏好柔软绵密', shortHigh: '脆感优先', shortLow: '柔软优先' },
  soft: { label: '柔软偏好', high: '偏爱柔软绵密', low: '偏好紧实脆爽', shortHigh: '柔软优先', shortLow: '紧实优先' },
  juicy: { label: '多汁偏好', high: '追求爆汁感', low: '不在意汁水', shortHigh: '爆汁优先', shortLow: '干爽优先' },
  familiar: { label: '熟悉感', high: '熟悉可靠优先', low: '不依赖熟悉感', shortHigh: '熟悉感优先', shortLow: '陌生感免疫' },
  novel: { label: '新奇度', high: '愿意尝鲜', low: '回避陌生', shortHigh: '尝鲜优先', shortLow: '新奇设限' },
  social: { label: '分享性', high: '适合分享/社交', low: '更偏独享', shortHigh: '分享优先', shortLow: '独享优先' },
  effort: { label: '处理成本', high: '愿意为风味付出处理成本', low: '要省事', shortHigh: '愿为风味费事', shortLow: '省事优先' },
  aesthetic: { label: '审美价值', high: '为颜值/仪式感买单', low: '实用优先', shortHigh: '颜值优先', shortLow: '实用优先' },
  bold: { label: '风味强度', high: '要强烈有个性', low: '清淡温和', shortHigh: '浓烈优先', shortLow: '清淡优先' },
  seasonal: { label: '时令感', high: '在意时令/季节', low: '全年稳定', shortHigh: '时令优先', shortLow: '稳定优先' },
  playful: { label: '趣味性', high: '好玩有趣', low: '稳重', shortHigh: '趣味优先', shortLow: '稳重优先' },
  warm: { label: '温度感', high: '温暖治愈', low: '清爽冷静', shortHigh: '温暖优先', shortLow: '清爽优先' },
};

const GENERIC_WORDS = [
  '温柔',
  '顾家',
  '务实',
  '善良',
  '敏感',
  '坚强',
  '独立',
  '完美主义',
  '热爱生活',
  '内心丰富',
  '注重细节',
  '有责任心',
  '向往自由',
  '追求稳定',
  '慢热',
  '佛系',
  '自律',
  '情绪稳定',
  '安全感',
  '重感情',
];

const CACHE_TTL_MS = 10 * 60 * 1000;
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 1000;

const cache = new Map<string, { at: number; report: Report; meta: any }>();
const rate = new Map<string, { count: number; reset: number }>();

function cors(res: any) {
  res.setHeader('Access-Control-Allow-Origin', process.env.AI_REPORT_ALLOW_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
}

function clean(value: any) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .replace(/[\u0000-\u001f]/g, '')
    .trim();
}

function round(value: number, digits = 2) {
  return Number(value.toFixed(digits));
}

function sanitize(payload: Payload) {
  const comparisons = Array.isArray(payload.comparisons)
    ? payload.comparisons.slice(-24).map((c) => ({
        round: Number(c.round) || 0,
        pair: (Array.isArray(c.pair) ? [String(c.pair[0]), String(c.pair[1])] : ['', '']) as [string, string],
        choice: ['A', 'B', 'Both', 'Neither', 'Skip'].includes(c.choice) ? c.choice : 'Skip',
      }))
    : [];
  return {
    championId: typeof payload.championId === 'string' ? payload.championId : '',
    runnerUpId: typeof payload.runnerUpId === 'string' ? payload.runnerUpId : null,
    selectedFruits: Array.isArray(payload.selectedFruits)
      ? payload.selectedFruits.filter((x) => typeof x === 'string').slice(0, 8)
      : [],
    comparisons,
  };
}

function nameOf(data: any, id: string) {
  return data.fruits?.[id]?.nameZh || data.fruits?.[id]?.name || id;
}

function choiceLabel(detail: any) {
  if (detail.choice === 'Both') return '两个都要';
  if (detail.choice === 'Neither') return '两个都不要';
  if (detail.choice === 'Skip') return '跳过';
  return `选${detail.chosenName}`;
}

function computePreference(data: any, payload: Payload) {
  const traits = data.traits || {};
  const comparisons = payload.comparisons || [];
  const sums = Object.fromEntries(AXES.map((axis) => [axis, 0])) as Record<Axis, number>;
  let decisive = 0;
  const details: any[] = [];

  for (const comparison of comparisons) {
    const [a, b] = comparison.pair;
    if (!a || !b || !traits[a] || !traits[b]) continue;
    const sign = comparison.choice === 'A' ? 1 : comparison.choice === 'B' ? -1 : 0;
    if (sign) {
      decisive += 1;
      for (const axis of AXES) sums[axis] += sign * (traits[a][axis] - traits[b][axis]);
    }
    const deltas = AXES.map((axis) => ({
      key: axis,
      label: AXIS_INFO[axis].label,
      value: round(traits[a][axis] - traits[b][axis], 3),
    }))
      .filter((item) => Math.abs(item.value) >= 0.08)
      .sort((x, y) => Math.abs(y.value) - Math.abs(x.value))
      .slice(0, 3);
    details.push({
      round: comparison.round,
      pair: comparison.pair,
      pairNames: [nameOf(data, a), nameOf(data, b)],
      choice: comparison.choice,
      chosenName:
        comparison.choice === 'A'
          ? nameOf(data, a)
          : comparison.choice === 'B'
            ? nameOf(data, b)
            : '',
      rejectedName:
        comparison.choice === 'A'
          ? nameOf(data, b)
          : comparison.choice === 'B'
            ? nameOf(data, a)
            : '',
      alignment: 0,
      deltas,
    });
  }

  const count = Math.max(1, decisive);
  let scored = AXES.map((axis) => ({ key: axis, value: round(sums[axis] / count, 3) })).sort(
    (a, b) => Math.abs(b.value) - Math.abs(a.value)
  );

  if (!decisive) {
    const champion = traits[payload.championId || ''] || {};
    scored = AXES.map((axis) => ({ key: axis, value: round((champion[axis] ?? 0.5) - 0.5, 3) })).sort(
      (a, b) => Math.abs(b.value) - Math.abs(a.value)
    );
  }

  let chosen = scored.filter((item) => Math.abs(item.value) >= 0.035).slice(0, 5);
  if (!chosen.length) chosen = scored.slice(0, 3);

  const axes = chosen.map((item) => {
    const info = AXIS_INFO[item.key];
    return {
      key: item.key,
      value: item.value,
      weight: round(Math.abs(item.value), 2),
      direction: item.value >= 0 ? 1 : -1,
      label: info.label,
      phrase: item.value >= 0 ? info.high : info.low,
      short: item.value >= 0 ? info.shortHigh : info.shortLow,
    };
  });

  for (const detail of details) {
    if (detail.choice !== 'A' && detail.choice !== 'B') continue;
    const a = detail.pair[0];
    const b = detail.pair[1];
    const chosenId = detail.choice === 'A' ? a : b;
    const rejectedId = detail.choice === 'A' ? b : a;
    let alignment = 0;
    for (const axis of axes) {
      alignment += axis.value * ((traits[chosenId]?.[axis.key] ?? 0.5) - (traits[rejectedId]?.[axis.key] ?? 0.5));
    }
    detail.alignment = round(alignment, 3);
  }

  const decisiveDetails = details.filter((item) => item.choice === 'A' || item.choice === 'B');
  const contradictions = decisiveDetails
    .filter((item) => item.alignment < -0.03)
    .sort((a, b) => a.alignment - b.alignment)
    .slice(0, 2);
  const keyComparisons = decisiveDetails
    .slice()
    .sort((a, b) => Math.abs(b.alignment) - Math.abs(a.alignment))
    .slice(0, 4);

  const consistency = decisive
    ? round(decisiveDetails.filter((item) => item.alignment >= 0).length / decisive, 2)
    : 1;

  const topTraits = (id: string) => {
    const vector = traits[id] || {};
    return AXES.map((axis) => ({ axis, value: vector[axis] ?? 0.5 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 3)
      .map((item) => AXIS_INFO[item.axis].shortHigh);
  };

  return {
    championId: payload.championId,
    runnerUpId: payload.runnerUpId,
    championName: nameOf(data, payload.championId || ''),
    runnerName: payload.runnerUpId ? nameOf(data, payload.runnerUpId) : '',
    selectedNames: payload.selectedFruits.map((id) => nameOf(data, id)),
    total: details.length,
    axes,
    keyComparisons,
    contradictions,
    consistency,
    decision: {
      both: comparisons.filter((item) => item.choice === 'Both').length,
      neither: comparisons.filter((item) => item.choice === 'Neither').length,
      skip: comparisons.filter((item) => item.choice === 'Skip').length,
      total: comparisons.length,
      consistency,
    },
    topLabels: axes.slice(0, 3).map((axis) => axis.short),
    championTop: topTraits(payload.championId || ''),
    runnerTop: payload.runnerUpId ? topTraits(payload.runnerUpId) : [],
    fruitNames: Object.values(data.fruits || {})
      .flatMap((fruit: any) => [fruit.nameZh, fruit.name])
      .filter((name: any) => typeof name === 'string' && name.length >= 1),
  };
}

function focusExcerpt(excerpt: string, fruitName: string) {
  const index = fruitName ? excerpt.indexOf(fruitName) : -1;
  if (index < 0) return excerpt.slice(0, 280);
  return excerpt.slice(Math.max(0, index - 80), Math.min(excerpt.length, index + 180));
}

function collectEvidence(data: any, context: any): Citation[] {
  const picks: Array<{ id: string; role: string; priority: number }> = [];
  const add = (id: string, role: string, priority: number) => {
    if (!id || !data.fruits?.[id]) return;
    if (picks.some((item) => item.id === id)) return;
    picks.push({ id, role, priority });
  };

  add(context.championId, '本命', 0);
  add(context.runnerUpId, '亚军', 1);
  const traits = data.traits || {};
  for (const axis of context.axes.slice(0, 3)) {
    const ids = Object.keys(traits);
    if (!ids.length) continue;
    const sorted = ids.slice().sort((a, b) => {
      const av = traits[a]?.[axis.key] ?? 0.5;
      const bv = traits[b]?.[axis.key] ?? 0.5;
      return axis.direction > 0 ? bv - av : av - bv;
    });
    add(sorted[0], '对照', 2);
  }

  const candidates: Array<Citation & { score: number }> = [];
  for (const pick of picks) {
    const fruit = data.fruits[pick.id];
    const list = Array.isArray(fruit?.citations) ? fruit.citations.slice() : [];
    list.sort((a: any, b: any) => (Number(b?.votes) || 0) - (Number(a?.votes) || 0));
    for (const citation of list.slice(0, 2)) {
      if (!citation?.url) continue;
      const rawExcerpt = clean(citation.excerpt).slice(0, 360);
      const excerpt = focusExcerpt(rawExcerpt, fruit.nameZh || fruit.name || '');
      if (!excerpt) continue;
      candidates.push({
        url: citation.url,
        title: citation.title || undefined,
        author: citation.author || undefined,
        excerpt,
        role: pick.role,
        sourceFruit: fruit.nameZh || fruit.name || pick.id,
        score: (3 - pick.priority) * 10 + Math.log10((Number(citation.votes) || 0) + 1) * 3 + Math.min(excerpt.length, 200) / 100,
      });
    }
  }

  const seen = new Set<string>();
  return candidates
    .sort((a, b) => b.score - a.score)
    .filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    })
    .slice(0, 8)
    .map(({ score, ...item }) => item);
}

function contextText(context: any) {
  const axisLines = context.axes
    .map((axis: any) => `${axis.label} ${axis.value >= 0 ? '+' : ''}${axis.value.toFixed(2)}（${axis.phrase}）`)
    .join('\n');
  const compareLines = context.keyComparisons
    .map((item: any) => {
      const deltaText = item.deltas
        .slice(0, 2)
        .map((delta: any) => `${delta.label}${delta.value >= 0 ? '更高' : '更低'}`)
        .join('、');
      return `第${item.round}轮：${item.pairNames[0]} vs ${item.pairNames[1]} → ${choiceLabel(item)}${deltaText ? `；差异：${deltaText}` : ''}`;
    })
    .join('\n');
  const tensionLines = context.contradictions.length
    ? context.contradictions
        .map(
          (item: any) =>
            `第${item.round}轮：你放弃了更符合主偏好的${item.rejectedName}，选了${item.chosenName}（一致性 ${item.alignment}）`
        )
        .join('\n')
    : '（没有明显矛盾，请从 Both/Neither/Skip 的使用里找边界）';
  return [
    `本命：${context.championName}${context.runnerName ? `；亚军：${context.runnerName}` : ''}`,
    context.selectedNames.length ? `最初选择：${context.selectedNames.join('、')}` : '',
    `偏好向量：\n${axisLines || '（样本太少，请主要依据本命水果与关键对决）'}`,
    `决策风格：A/B ${context.total - context.decision.both - context.decision.neither - context.decision.skip} 次，Both ${context.decision.both} 次，Neither ${context.decision.neither} 次，Skip ${context.decision.skip} 次；与主偏好一致率 ${Math.round(context.consistency * 100)}%`,
    `关键对决：\n${compareLines || '（无有效对决）'}`,
    `矛盾点：\n${tensionLines}`,
    `本命高频特质：${context.championTop.join('、') || '（未知）'}`,
    context.runnerName ? `亚军高频特质：${context.runnerTop.join('、') || '（未知）'}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

function evidenceText(evidence: Citation[]) {
  return evidence
    .map(
      (item, index) =>
        `[${index + 1}] 来源：${item.sourceFruit || '知乎'}（${item.role || '资料'}）\n${item.title || '知乎内容'}${item.author ? ` — ${item.author}` : ''}\n${item.excerpt}`
    )
    .join('\n\n');
}

const JSON_SCHEMA = `{
  "verdict": "不超过22字的判词，锋利、不像夸奖",
  "summary": "80-150字，开头必须是具体行为，不要用“你是一个/你是一位”",
  "sections": [
    {"title": "你的取舍算法", "body": "60-140字"},
    {"title": "你真正保护的东西", "body": "60-140字"},
    {"title": "你的反常识点", "body": "60-140字"}
  ],
  "tension": {"title": "不超过16字", "body": "60-140字，解释一个真实矛盾或边界", "roundRefs": [2]},
  "claims": [
    {"text": "不超过90字的具体观察", "quote": "从对应摘录原样复制的8-60字", "citationIds": [1], "roundRefs": [2]}
  ],
  "experiment": "不超过80字，未来7天可做的一次小实验",
  "shareCard": {"title": "不超过18字", "subtitle": "不超过36字", "tags": ["标签1", "标签2", "标签3"]},
  "caveat": "一句话免责声明"
}`;

function buildDraftPrompt(context: any, evidence: Citation[]) {
  const system = [
    '你是「果相图鉴」的首席人格撰稿人。',
    '你擅长把味觉选择写成锋利、具体、可验证的人性观察；你讨厌星座式套话。',
    '你必须只基于用户的对决数据和提供的知乎摘录写作，不做心理诊断，不编造引用，不给医疗建议。',
    '判断标准：一句话能不能换到另一个人身上？能，就是废话，重写。',
    '示例——坏：你温柔、顾家、务实，喜欢熟悉的东西。',
    '好：你在第3轮放弃更甜的芒果选苹果，第5轮又对山楂选Neither——你要的不是刺激，是可控的惊喜。',
    '输出严格 JSON，不要 Markdown，不要解释。',
  ].join('\n');

  const user = [
    '【用户数据】',
    contextText(context),
    '',
    '【知乎证据】',
    evidenceText(evidence) || '（无可用摘录）',
    '',
    '【写作要求】',
    '1. 必须引用至少 3 个不同的具体轮次（用“第N轮”表述），轮次只能来自上面的关键对决/矛盾点。',
    '2. claims 写 2-3 条；其中至少 2 条必须带 roundRefs，且 roundRefs 必须是上面真实出现的轮次。',
    '3. 每条 claim 的 quote 必须从对应 citationIds 的摘录里逐字复制 8-60 字，不得改写、不得拼接。',
    '4. tension 必须使用一个真实矛盾；如果没有明显矛盾，就从 Both/Neither/Skip 里找一个“边界”，并引用对应轮次。',
    '5. 禁用词：' + GENERIC_WORDS.join('、') + '。如果一句话删掉后不影响信息量，就删掉。',
    '6. 不要用“你是一个/你是一位/测试显示/心理学上”开头；不要下诊断，不要用绝对化判断。',
    '7. verdict 要像朋友一针见血的判断，不要像颁奖词。',
    '8. experiment 必须具体到未来 7 天能做的一件事，不要写“多尝试”。',
    '9. shareCard 要像截图会想发出去的卡片，不要复述 summary。',
    '10. 正文不要把偏好向量原样写成“X为正/负”，要翻译成行为。',
    '11. claim 里出现具体水果时，citationIds 必须包含该水果的引用；不要用枇杷的句子证明香蕉。',
    '12. 只输出 JSON，结构如下：',
    JSON_SCHEMA,
  ].join('\n');

  return { system, user };
}

function buildRepairPrompt(context: any, evidence: Citation[], raw: any, issues: string[]) {
  const system =
    '你是严格的数据修复编辑。你只修复 JSON 的结构、引用和具体性，不改变事实。只输出修复后的 JSON，不要 Markdown，不要解释。';
  const user = [
    '【原稿】',
    JSON.stringify(raw || {}, null, 2).slice(0, 8000),
    '',
    '【必须修复的问题】',
    issues.map((issue) => `- ${issue}`).join('\n'),
    '',
    '【用户数据】',
    contextText(context),
    '',
    '【知乎证据】',
    evidenceText(evidence) || '（无可用摘录）',
    '',
    '【修复规则】',
    '保留原稿中合理的判断；删除泛化句；补足具体轮次和矛盾；claims 的 quote 必须逐字来自对应摘录；不要新增不存在的轮次或引用。',
    '必须输出与下面完全一致的结构：',
    JSON_SCHEMA,
  ].join('\n');
  return { system, user };
}

function buildCriticPrompt(context: any, report: Report) {
  const system = [
    '你是「果相图鉴」的主编，不是润色师。',
    '你的任务是把“正确但普通”的初稿改成“具体、锋利、有画面”的终稿。',
    '只输出 JSON，不要 Markdown，不要解释。',
  ].join('\n');
  const user = [
    '【初稿】',
    JSON.stringify(report, null, 2).slice(0, 8000),
    '',
    '【用户数据】',
    contextText(context),
    '',
    '【编辑要求】',
    '1. 删掉所有可以套在任何人身上的句子；如果一段删掉后信息量不变，就重写或删除。',
    '2. 至少保留/增加 3 个具体轮次引用；不能编造轮次。',
    '3. 强化一个真实矛盾：为什么你会在某一轮做出和整体偏好不一致的选择？',
    '4. verdict 更狠一点，但不要侮辱；summary 开头必须是行为，不是形容词。',
    '5. claims 的 citationIds 和 quote 不要改；可以改 text/roundRefs，但 roundRefs 必须真实。',
    '6. 保留 sections 三段式、tension、experiment、shareCard；总字数不要膨胀。',
    '7. 正文不要出现“权重为正/负”这类分析口吻；claim 提到水果时，引用来源必须对得上该水果。',
    '8. 只输出同样结构的 JSON：',
    JSON_SCHEMA,
  ].join('\n');
  return { system, user };
}

function normalizeForQuote(text: string) {
  return clean(text)
    .replace(/[，。！？、；：""''（）()《》【】\[\]…—\-.,!?;:'"`~·]/g, '')
    .toLowerCase();
}

function quoteGrounded(quote: string, excerpts: string[]) {
  const normalized = normalizeForQuote(quote);
  if (normalized.length < 6) return false;
  return excerpts.some((excerpt) => normalizeForQuote(excerpt).includes(normalized));
}

function extractRounds(text: string) {
  return Array.from(text.matchAll(/第\s*(\d+)\s*轮/g)).map((match) => Number(match[1]));
}

function validateReport(
  raw: any,
  context: any,
  citations: Citation[],
  payload: Payload
): { report: Report | null; issues: string[] } {
  const issues: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { report: null, issues: ['输出不是 JSON 对象'] };
  }

  const verdict = clean(raw.verdict || raw.headline).slice(0, 30);
  const summary = clean(raw.summary).slice(0, 300);
  if (verdict.length < 4) issues.push('缺少 verdict 或过短');
  if (summary.length < 40) issues.push('summary 少于 40 字');

  const sections: Section[] = Array.isArray(raw.sections)
    ? raw.sections
        .slice(0, 4)
        .map((item: any) => ({ title: clean(item?.title).slice(0, 20), body: clean(item?.body).slice(0, 260) }))
        .filter((item: Section) => item.title && item.body.length >= 30)
    : [];
  if (sections.length < 2) issues.push('sections 至少需要 2 段有效内容');

  const validRounds = new Set(payload.comparisons.map((item) => item.round));
  const normalizeRounds = (value: any) =>
    Array.isArray(value)
      ? [...new Set(value.map(Number).filter((n) => Number.isInteger(n) && validRounds.has(n)))]
      : [];

  const tensionRaw = raw.tension;
  const tension: Tension = {
    title: clean(tensionRaw?.title || '你的边界').slice(0, 16),
    body: clean(tensionRaw?.body).slice(0, 220),
    roundRefs: normalizeRounds(tensionRaw?.roundRefs),
  };
  if (tension.body.length < 30) issues.push('tension.body 少于 30 字');
  if (!tension.roundRefs.length) issues.push('tension 缺少有效 roundRefs');

  const claims: Claim[] = [];
  const rawClaims = Array.isArray(raw.claims) ? raw.claims.slice(0, 5) : [];
  for (const [index, item] of rawClaims.entries()) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text).slice(0, 110);
    const quote = clean(item.quote).slice(0, 90);
    const ids: number[] = Array.isArray(item.citationIds)
      ? [
          ...new Set(
            (item.citationIds as unknown[])
              .map((n) => Number(n))
              .filter((n) => Number.isInteger(n) && n >= 1 && n <= citations.length)
          ),
        ]
      : [];
    const roundRefs = normalizeRounds(item.roundRefs);
    if (!text || text.length < 6 || ids.length === 0) continue;
    const excerpts = ids.map((id) => citations[id - 1]?.excerpt || '');
    if (!quoteGrounded(quote, excerpts)) continue;
    claims.push({ text, quote, citationIds: ids, roundRefs });
  }
  for (let index = claims.length - 1; index >= 0; index -= 1) {
    const claim = claims[index];
    const citedText = claim.citationIds.map((id) => citations[id - 1]?.excerpt || '').join('\n');
    let mentioned = (context.fruitNames || []).filter((name: string) => claim.text.includes(name));
    mentioned = mentioned.filter(
      (name: string) => !mentioned.some((other: string) => other !== name && other.includes(name))
    );
    if (mentioned.length > 0 && !mentioned.some((name: string) => citedText.includes(name))) {
      claims.splice(index, 1);
    }
  }
  if (claims.length < 2) issues.push('claims 至少需要 2 条有效观察');

  const claimsWithRounds = claims.filter((item) => item.roundRefs.length > 0).length;
  if (claimsWithRounds < 2) issues.push('至少 2 条 claim 需要真实 roundRefs');

  const allText = [
    verdict,
    summary,
    ...sections.map((item) => `${item.title} ${item.body}`),
    tension.body,
    ...claims.map((item) => item.text),
  ].join('\n');
  const textRounds = extractRounds(allText).filter((n) => validRounds.has(n));
  const usedRounds = new Set([...textRounds, ...claims.flatMap((item) => item.roundRefs)]);
  if (usedRounds.size < 3) issues.push('全文至少需要引用 3 个不同的真实轮次');

  const genericCount = GENERIC_WORDS.reduce((count, word) => count + (allText.split(word).length - 1), 0);
  if (genericCount >= 3) issues.push(`泛化词过多（${genericCount} 个），请换成具体行为`);

  if (/^你(是|属于|就是)一(个|位)/.test(summary) || /^你(是|属于|就是)一(个|位)/.test(verdict)) {
    issues.push('开头不要用“你是一个/你是一位”');
  }

  if (issues.length > 0) {
    if (process.env.AI_REPORT_DEBUG === '1') console.error('[validate issues]', issues);
    return { report: null, issues };
  }

  const experiment = clean(raw.experiment).slice(0, 90);
  const shareTitle = clean(raw.shareCard?.title).slice(0, 20);
  const shareSubtitle = clean(raw.shareCard?.subtitle).slice(0, 40);
  const shareTags = Array.isArray(raw.shareCard?.tags)
    ? raw.shareCard.tags.map((tag: any) => clean(tag).slice(0, 8)).filter(Boolean).slice(0, 4)
    : [];

  const used = new Set<number>(claims.flatMap((claim) => claim.citationIds));
  const usedCitations = [...used].sort((a, b) => a - b).map((id) => citations[id - 1]).filter(Boolean);

  const report: Report = {
    version: 2,
    verdict,
    headline: verdict,
    summary,
    sections,
    tension,
    claims,
    experiment:
      experiment ||
      `下次在水果摊前，先问自己：我想要的是${context.topLabels[0] || '这个味道'}，还是只是熟悉？`,
    shareCard: {
      title: shareTitle || `${context.championName}型：${context.topLabels[0] || '味觉优先'}`,
      subtitle: shareSubtitle || `${context.total} 轮对决后，你的选择指向${context.topLabels.slice(0, 2).join('、')}。`,
      tags: shareTags.length >= 2 ? shareTags : context.topLabels.slice(0, 3),
    },
    citations: usedCitations,
    caveat: clean(raw.caveat).slice(0, 160) || '水果性格描述为趣味文学隐喻，不构成心理学或性格评估。',
    takeaways: claims.map((claim) => claim.text),
  };

  return { report, issues: [] };
}

function scoreReport(report: Report) {
  const text = [
    report.verdict,
    report.summary,
    ...report.sections.map((section) => `${section.title} ${section.body}`),
    report.tension.body,
    ...report.claims.map((claim) => claim.text),
  ].join('\n');
  const rounds = new Set(extractRounds(text));
  const claimsWithRounds = report.claims.filter((claim) => claim.roundRefs.length > 0).length;
  const genericCount = GENERIC_WORDS.reduce((count, word) => count + (text.split(word).length - 1), 0);
  return rounds.size * 3 + claimsWithRounds * 2 + report.sections.length * 2 + (report.tension ? 2 : 0) - genericCount * 2;
}

function extractQuote(evidence: Citation[]) {
  for (const item of evidence) {
    const sentences = item.excerpt
      .split(/[。！？!?；;]/)
      .map((sentence) => clean(sentence))
      .filter((sentence) => sentence.length >= 8);
    for (const sentence of sentences) {
      const quote = sentence.slice(0, 48);
      if (quote.length >= 8) return { quote, citation: item };
    }
  }
  return null;
}

function fallbackReport(data: any, context: any, evidence: Citation[]): Report {
  const champion = data.fruits?.[context.championId];
  const top = context.topLabels[0] || '味觉优先';
  const second = context.topLabels[1] || '边界';
  const contradiction = context.contradictions[0];
  const key = context.keyComparisons[0];
  const claims: Claim[] = [];
  const quoted = extractQuote(evidence);

  if (quoted) {
    const index = evidence.indexOf(quoted.citation) + 1;
    claims.push({
      text: `你选 ${context.championName}，不只是口味，更像是在选一种${top}。`,
      quote: quoted.quote,
      citationIds: [index],
      roundRefs: key ? [key.round] : [],
    });
  }

  const summaryParts = [
    champion?.note ? clean(champion.note).slice(0, 90) : '',
    key
      ? `第${key.round}轮你在 ${key.pairNames.join(' vs ')} 里${choiceLabel(key)}，把${top}放在了更前面。`
      : `你在 ${context.total} 轮对决里，一直把${top}放在更前面。`,
  ].filter(Boolean);
  const summary = summaryParts.join(' ').slice(0, 160);

  const tension = contradiction
    ? {
        title: '你的边界',
        body: `第${contradiction.round}轮你放弃了更符合主偏好的${contradiction.rejectedName}，选了${contradiction.chosenName}。这不是自相矛盾，而是你在${second}上留了一个例外。`,
        roundRefs: [contradiction.round],
      }
    : {
        title: '你的边界',
        body: `你对 Both/Neither/Skip 的使用暴露了一个边界：${second}并不是越多越好，你要的是可控。`,
        roundRefs: key ? [key.round] : [],
      };

  return {
    version: 2,
    verdict: `${context.championName}型：${top}，${second}设限`.slice(0, 30),
    headline: `${context.championName}型：${top}，${second}设限`.slice(0, 30),
    summary,
    sections: [
      {
        title: '你的取舍算法',
        body: `在 ${context.total} 轮里，你的有效选择与主偏好一致率约 ${Math.round(context.consistency * 100)}%。你不是在挑水果，你是在反复确认：${top}可以，${second}不能过量。`,
      },
      {
        title: '你真正保护的东西',
        body: clean(champion?.portrait?.text || champion?.note || `${context.championName}的熟悉感，是你对稳定体验的偏好。`).slice(0, 130),
      },
      {
        title: '你的反常识点',
        body: contradiction
          ? `第${contradiction.round}轮你选了${contradiction.chosenName}而不是${contradiction.rejectedName}，说明${second}不是你的禁区，只是不能被默认。`
          : `你会用 Both 保留可能性，也会用 Neither 拒绝勉强——你的反常识点是：你不是选择困难，你只是拒绝低质量的二选一。`,
      },
    ],
    tension,
    claims,
    experiment: `未来 7 天，买一次你平时不会买的${second}水果，只买一个，记录你是真的不喜欢，还是只是没在熟悉的位置遇到它。`,
    shareCard: {
      title: `${context.championName}型：${top}`,
      subtitle: `${context.total} 轮之后，你的味觉比你以为的更有边界。`,
      tags: context.topLabels.slice(0, 3),
    },
    citations: claims.map((claim) => evidence[claim.citationIds[0] - 1]).filter(Boolean),
    caveat: '水果性格描述为趣味文学隐喻，不构成心理学或性格评估。',
    takeaways: claims.map((claim) => claim.text),
  };
}

function stripJson(text: string) {
  return String(text || '')
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
}

async function fetchJson(url: string, init: RequestInit, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(JSON.stringify({ event: 'ai_provider_http_error', status: res.status, body: body.slice(0, 500) }));
      return null;
    }
    return await res.json();
  } catch (error: any) {
    console.error(
      JSON.stringify({
        event: 'ai_provider_error',
        message: String(error?.message || error).slice(0, 300),
        aborted: Boolean(error?.name === 'AbortError'),
      })
    );
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callZhihu(system: string, user: string, model: string) {
  const secret = process.env.ZHIHU_ACCESS_SECRET;
  if (!secret) return null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const json: any = await fetchJson(
      'https://developer.zhihu.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${secret}`,
          'x-request-timestamp': String(Math.floor(Date.now() / 1000)),
        },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
      },
      28000
    );
    const content = json?.choices?.[0]?.message?.content;
    if (content) {
      try {
        return JSON.parse(stripJson(content));
      } catch {
        // retry once
      }
    }
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 1600));
  }
  return null;
}

async function callGemini(system: string, user: string, model: string) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const json: any = await fetchJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.75, responseMimeType: 'application/json' },
      }),
    },
    20000
  );
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  try {
    return JSON.parse(stripJson(text));
  } catch {
    return null;
  }
}

function providers() {
  const explicit = String(process.env.AI_REPORT_PROVIDER || 'auto').toLowerCase();
  const hasZhihu = Boolean(process.env.ZHIHU_ACCESS_SECRET);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  if (explicit === 'zhihu') return hasZhihu ? ['zhihu'] : [];
  if (explicit === 'gemini') return hasGemini ? ['gemini'] : [];
  return [hasZhihu ? 'zhihu' : null, hasGemini ? 'gemini' : null].filter(Boolean) as string[];
}

function modelsFor(provider: string) {
  if (provider === 'zhihu') {
    const draft = process.env.ZHIHU_AI_MODEL || 'zhida-fast-1p5';
    const critic = process.env.ZHIHU_CRITIC_MODEL || draft;
    return { draft, critic };
  }
  const draft = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
  const critic = process.env.GEMINI_CRITIC_MODEL || draft;
  return { draft, critic };
}

async function callModel(provider: string, system: string, user: string, model: string) {
  return provider === 'zhihu' ? callZhihu(system, user, model) : callGemini(system, user, model);
}

async function generateWithProvider(provider: string, context: any, evidence: Citation[], payload: Payload) {
  const { draft: draftModel, critic: criticModel } = modelsFor(provider);
  const prompt = buildDraftPrompt(context, evidence);
  const twoPass = process.env.AI_REPORT_TWO_PASS !== '0';
  let passes = 0;

  let raw = await callModel(provider, prompt.system, prompt.user, draftModel);
  passes += 1;

  if (!raw) {
    raw = await callModel(
      provider,
      prompt.system,
      prompt.user + '\n上次输出不是合法 JSON。请只输出一个合法 JSON 对象，不要任何解释。',
      draftModel
    );
    passes += 1;
  }

  let validation = validateReport(raw, context, evidence, payload);
  if (!validation.report) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const repair = buildRepairPrompt(
      context,
      evidence,
      raw,
      validation.issues.length ? validation.issues : ['输出无法解析或缺少关键结构']
    );
    const repaired = await callModel(provider, repair.system, repair.user, draftModel);
    passes += 1;
    validation = validateReport(repaired, context, evidence, payload);
  }

  if (!validation.report) return { report: null, model: draftModel, passes };

  let report = validation.report;
  let usedModel = draftModel;

  if (twoPass) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const critique = buildCriticPrompt(context, report);
    const critiqued = await callModel(provider, critique.system, critique.user, criticModel);
    passes += 1;
    const second = validateReport(critiqued, context, evidence, payload);
    if (second.report && scoreReport(second.report) >= scoreReport(report)) {
      report = second.report;
      usedModel = criticModel;
    }
  }

  return { report, model: usedModel, passes };
}

function rateLimited(key: string) {
  const now = Date.now();
  const entry = rate.get(key);
  if (!entry || entry.reset <= now) {
    rate.set(key, { count: 1, reset: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

async function run(req: any, res: any) {
  cors(res);
  if (req.method === 'GET') {
    const list = providers();
    const zhihuModels = modelsFor('zhihu');
    const geminiModels = modelsFor('gemini');
    res.status(200).json({
      ok: true,
      configured: list.length > 0,
      providers: list,
      zhihuModel: zhihuModels.draft,
      zhihuCriticModel: zhihuModels.critic,
      geminiModel: geminiModels.draft,
      geminiCriticModel: geminiModels.critic,
      twoPass: process.env.AI_REPORT_TWO_PASS !== '0',
    });
    return;
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'method_not_allowed' });
    return;
  }

  const forwardedRaw = req.headers?.['x-forwarded-for'];
  const forwarded = Array.isArray(forwardedRaw) ? forwardedRaw[0] : forwardedRaw;
  const ip = String(forwarded || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  if (rateLimited(ip)) {
    res.status(429).json({ ok: false, error: 'rate_limited' });
    return;
  }

  const payload = sanitize((req.body || {}) as Payload);
  if (!payload.championId || !reportData.fruits?.[payload.championId]) {
    res.status(400).json({ ok: false, error: 'invalid_champion' });
    return;
  }

  const key = JSON.stringify(payload);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    res.status(200).json({ ok: true, report: cached.report, meta: { ...cached.meta, cached: true } });
    return;
  }

  const context = computePreference(reportData, payload);
  const evidence = collectEvidence(reportData, context);
  const start = Date.now();

  let report: Report | null = null;
  let provider = 'none';
  let model = '';
  let passes = 0;

  for (const candidate of providers()) {
    provider = candidate;
    const result = await generateWithProvider(candidate, context, evidence, payload);
    passes += result.passes;
    if (result.report) {
      report = result.report;
      model = result.model;
      break;
    }
  }

  const latencyMs = Date.now() - start;
  if (!report) {
    const fallback = fallbackReport(reportData, context, evidence);
    console.log(JSON.stringify({ event: 'ai_report', ok: false, provider, latencyMs, passes, fallback: true }));
    res.status(200).json({
      ok: false,
      reason: providers().length === 0 ? 'not_configured' : 'generation_failed',
      fallback,
      meta: { provider, latencyMs, passes, axes: context.topLabels, model },
    });
    return;
  }

  const meta = {
    provider,
    model,
    passes,
    latencyMs,
    claims: report.claims.length,
    rounds: context.total,
    axes: context.topLabels,
    cached: false,
  };
  cache.set(key, { at: Date.now(), report, meta });
  if (cache.size > 100) {
    const oldest = [...cache.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) cache.delete(oldest[0]);
  }
  console.log(JSON.stringify({ event: 'ai_report', ok: true, ...meta }));
  res.status(200).json({ ok: true, report, meta });
}

export const config = { maxDuration: 60 };

export default async function handler(req: any, res: any) {
  try {
    await run(req, res);
  } catch (error: any) {
    const detail = String(error?.stack || error?.message || error).slice(0, 1500);
    console.error(JSON.stringify({ event: 'ai_report_crash', detail }));
    if (!res.headersSent) {
      res.status(500).json({
        ok: false,
        error: 'internal_error',
        detail: process.env.VERCEL_ENV === 'production' ? undefined : detail,
      });
    }
  }
}
