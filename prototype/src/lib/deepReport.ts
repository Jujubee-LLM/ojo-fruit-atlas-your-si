import { fruitsData, fruitMap } from '@/stores/fruitsData';
import traits from '@/data/fruit-traits';
import {
  getInsightsForFruits,
  getFruitCommunityNote,
  getFruitZhihuPortrait,
  type ZhihuInsight,
} from '@/stores/zhihuInsights';

export type DeepReportPayload = {
  championId: string;
  runnerUpId?: string | null;
  selectedFruits: string[];
  comparisons: Array<{ round: number; pair: [string, string]; choice: string }>;
};

export type DeepReportCitation = {
  url: string;
  title?: string;
  author?: string;
  excerpt: string;
  role?: string;
  sourceFruit?: string;
};

export type DeepReportClaim = {
  text: string;
  quote: string;
  citationIds: number[];
  roundRefs: number[];
};

export type DeepReport = {
  version: 2;
  verdict: string;
  headline: string;
  summary: string;
  sections: Array<{ title: string; body: string }>;
  tension: { title: string; body: string; roundRefs: number[] };
  claims: DeepReportClaim[];
  experiment: string;
  shareCard: { title: string; subtitle: string; tags: string[] };
  citations: DeepReportCitation[];
  caveat: string;
  takeaways: string[];
};

type Axis =
  | 'sweet'
  | 'sour'
  | 'crisp'
  | 'soft'
  | 'juicy'
  | 'familiar'
  | 'novel'
  | 'social'
  | 'effort'
  | 'aesthetic'
  | 'bold'
  | 'seasonal'
  | 'playful'
  | 'warm';

const AXES: Axis[] = [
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
];

const AXIS_INFO: Record<Axis, { label: string; high: string; low: string; shortHigh: string; shortLow: string }> = {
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

const round = (value: number, digits = 2) => Number(value.toFixed(digits));

function nameOf(id: string) {
  return fruitMap[id]?.nameZh || fruitMap[id]?.name || id;
}

function choiceLabel(choice: string, chosenName: string) {
  if (choice === 'Both') return '两个都要';
  if (choice === 'Neither') return '两个都不要';
  if (choice === 'Skip') return '跳过';
  return chosenName ? `选${chosenName}` : '做出选择';
}

function computeContext(payload: DeepReportPayload) {
  const sums = Object.fromEntries(AXES.map((axis) => [axis, 0])) as Record<Axis, number>;
  let decisive = 0;
  const details: Array<{
    round: number;
    pair: [string, string];
    pairNames: [string, string];
    choice: string;
    chosenName: string;
    rejectedName: string;
    alignment: number;
    deltas: Array<{ key: Axis; label: string; value: number }>;
  }> = [];

  for (const comparison of payload.comparisons || []) {
    const [a, b] = comparison.pair;
    if (!traits[a] || !traits[b]) continue;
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
      pairNames: [nameOf(a), nameOf(b)],
      choice: comparison.choice,
      chosenName: comparison.choice === 'A' ? nameOf(a) : comparison.choice === 'B' ? nameOf(b) : '',
      rejectedName: comparison.choice === 'A' ? nameOf(b) : comparison.choice === 'B' ? nameOf(a) : '',
      alignment: 0,
      deltas,
    });
  }

  const count = Math.max(1, decisive);
  let scored = AXES.map((axis) => ({ key: axis, value: round(sums[axis] / count, 3) })).sort(
    (a, b) => Math.abs(b.value) - Math.abs(a.value)
  );
  if (!decisive) {
    const champion = traits[payload.championId] || {};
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
    const chosenId = detail.choice === 'A' ? detail.pair[0] : detail.pair[1];
    const rejectedId = detail.choice === 'A' ? detail.pair[1] : detail.pair[0];
    let alignment = 0;
    for (const axis of axes) {
      alignment +=
        axis.value * ((traits[chosenId]?.[axis.key] ?? 0.5) - (traits[rejectedId]?.[axis.key] ?? 0.5));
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

  let overrideLabel = '';
  if (contradictions[0]) {
    const detail = contradictions[0];
    const chosenId = detail.choice === 'A' ? detail.pair[0] : detail.pair[1];
    const rejectedId = detail.choice === 'A' ? detail.pair[1] : detail.pair[0];
    const diffs = AXES.map((axis) => ({
      axis,
      diff: (traits[chosenId]?.[axis] ?? 0.5) - (traits[rejectedId]?.[axis] ?? 0.5),
    }))
      .filter((item) => item.diff > 0.04)
      .sort((a, b) => b.diff - a.diff);
    overrideLabel = diffs[0] ? AXIS_INFO[diffs[0].axis].shortHigh : '';
  }
  const boundary = overrideLabel || axes[1]?.short || '边界';

  return {
    total: details.length,
    axes,
    keyComparisons,
    contradictions,
    consistency,
    both: (payload.comparisons || []).filter((item) => item.choice === 'Both').length,
    neither: (payload.comparisons || []).filter((item) => item.choice === 'Neither').length,
    skip: (payload.comparisons || []).filter((item) => item.choice === 'Skip').length,
    topLabels: axes.slice(0, 3).map((axis) => axis.short),
    boundary,
    overrideLabel,
    championName: nameOf(payload.championId),
    runnerName: payload.runnerUpId ? nameOf(payload.runnerUpId) : '',
    selectedNames: (payload.selectedFruits || []).map(nameOf),
  };
}

function focusExcerpt(excerpt: string, fruitName: string) {
  const text = String(excerpt || '').replace(/\s+/g, ' ').trim();
  const index = fruitName ? text.indexOf(fruitName) : -1;
  if (index < 0) return text.slice(0, 220);
  return text.slice(Math.max(0, index - 60), Math.min(text.length, index + 160));
}

function quoteFrom(excerpt: string) {
  const sentences = String(excerpt || '')
    .split(/[。！？!?；;]/)
    .map((sentence) => sentence.replace(/\s+/g, ' ').trim())
    .filter((sentence) => sentence.length >= 10);
  const sentence = sentences[0] || String(excerpt || '').replace(/\s+/g, ' ').trim();
  return sentence.slice(0, 44);
}

function mapInsights(insights: ZhihuInsight[], sourceFruit: string, role: string): DeepReportCitation[] {
  return insights
    .filter((item) => item?.url && item?.excerpt)
    .filter((item) => `${item.title || ''} ${item.excerpt || ''}`.includes(sourceFruit))
    .map((item) => ({
      url: item.url,
      title: item.title || undefined,
      author: item.author || undefined,
      excerpt: focusExcerpt(item.excerpt, sourceFruit),
      role,
      sourceFruit,
    }));
}

function buildCitations(payload: DeepReportPayload, context: ReturnType<typeof computeContext>) {
  const champion = fruitMap[payload.championId];
  const runner = payload.runnerUpId ? fruitMap[payload.runnerUpId] : null;
  const candidates: DeepReportCitation[] = [];
  if (champion) {
    candidates.push(
      ...mapInsights(getInsightsForFruits([champion.id], 3), champion.nameZh || champion.name, '本命')
    );
  }
  if (runner) {
    candidates.push(
      ...mapInsights(getInsightsForFruits([runner.id], 2), runner.nameZh || runner.name, '亚军')
    );
  }
  const seen = new Set<string>();
  return candidates.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

function buildClaims(
  payload: DeepReportPayload,
  context: ReturnType<typeof computeContext>,
  citations: DeepReportCitation[]
): DeepReportClaim[] {
  const claims: DeepReportClaim[] = [];
  const champion = fruitMap[payload.championId];
  const runner = payload.runnerUpId ? fruitMap[payload.runnerUpId] : null;
  const championCitation = citations.find((item) => item.sourceFruit === (champion?.nameZh || champion?.name));
  const runnerCitation = citations.find((item) => item.sourceFruit === (runner?.nameZh || runner?.name));
  const contradiction = context.contradictions[0];
  const key = context.keyComparisons[0];

  if (championCitation) {
    const index = citations.indexOf(championCitation) + 1;
    claims.push({
      text: `你选 ${champion?.nameZh || champion?.name}，不只是口味，更像是在选一种${context.topLabels[0] || '稳定感'}。`,
      quote: quoteFrom(championCitation.excerpt),
      citationIds: [index],
      roundRefs: key ? [key.round] : [],
    });
  }

  if (contradiction) {
    const citation = runnerCitation;
    if (citation && (!championCitation || citation.url !== championCitation.url)) {
      const index = citations.indexOf(citation) + 1;
      claims.push({
        text: `第${contradiction.round}轮你选了${contradiction.chosenName}而不是${contradiction.rejectedName}，说明当${context.overrideLabel || context.boundary}足够强时，${context.topLabels[0] || '熟悉感'}也会让位。`,
        quote: quoteFrom(citation.excerpt),
        citationIds: [index],
        roundRefs: [contradiction.round],
      });
    }
  } else if (runnerCitation && runner) {
    const index = citations.indexOf(runnerCitation) + 1;
    claims.push({
      text: `你让 ${runner.nameZh || runner.name} 走到亚军，说明你对${context.topLabels[1] || '另一种可能'}留了位置。`,
      quote: quoteFrom(runnerCitation.excerpt),
      citationIds: [index],
      roundRefs: key ? [key.round] : [],
    });
  }

  return claims;
}

export function buildLocalDeepReport(payload: DeepReportPayload): DeepReport {
  const context = computeContext(payload);
  const champion = fruitMap[payload.championId] || fruitsData[0];
  const runner = payload.runnerUpId ? fruitMap[payload.runnerUpId] : null;
  const citations = buildCitations(payload, context);
  const claims = buildClaims(payload, context, citations);
  const genericWords = ['温柔', '顾家', '务实', '善良', '敏感', '坚强', '独立', '完美主义', '热爱生活', '内心丰富', '注重细节', '有责任心', '向往自由', '追求稳定', '慢热', '佛系', '自律', '情绪稳定', '安全感', '重感情'];
  const portraitRaw = getFruitZhihuPortrait(champion.id)?.text || '';
  const note = getFruitCommunityNote(champion.id) || '';
  const portrait = note || (genericWords.some((word) => portraitRaw.includes(word)) ? '' : portraitRaw) || champion.personalityDescriptionZh;
  const contradiction = context.contradictions[0];
  const key = context.keyComparisons[0];
  const top = context.topLabels[0] || '熟悉感';
  const boundary = context.boundary;
  const override = context.overrideLabel || boundary;
  const second = context.axes[1];
  const tail = second
    ? second.direction > 0
      ? `${AXIS_INFO[second.key].label}护航`
      : `${boundary}设限`
    : '';
  const keyText = key
    ? `第${key.round}轮你在 ${key.pairNames[0]} 和 ${key.pairNames[1]} 之间${choiceLabel(key.choice, key.chosenName)}`
    : `你在 ${context.total} 轮对决里持续做选择`;
  const contradictionText = contradiction
    ? `第${contradiction.round}轮，你放弃更符合主偏好的${contradiction.rejectedName}，选了${contradiction.chosenName}`
    : `你对 Both/Neither/Skip 的使用，暴露了${boundary}的边界`;
  const verdict = `${champion.nameZh || champion.name}型：${top}${tail ? `，${tail}` : ''}`.slice(0, 30);
  const summary = `${keyText}；${contradictionText}。你的稳定项是${top}，但当${override}足够强时，${top}也会让位。`.slice(0, 180);

  return {
    version: 2,
    verdict,
    headline: verdict,
    summary,
    sections: [
      {
        title: '你的取舍算法',
        body: `在 ${context.total} 轮有效对决里，你的选择与主偏好一致率约 ${Math.round(context.consistency * 100)}%。你不是在选水果，你是在反复确认：${top}可以，${boundary}不能默认。${keyText}。`.slice(0, 180),
      },
      {
        title: '你真正保护的东西',
        body: `${portrait} 你保护的不是某一种水果，而是${top}带来的可控体验；${boundary}不是禁区，只是不能被默认。`.slice(0, 180),
      },
      {
        title: '你的反常识点',
        body: `${contradictionText}。这不是自相矛盾，而是当${override}足够强时，你愿意当场改判。`.slice(0, 180),
      },
    ],
    tension: {
      title: contradiction ? '你的边界' : '你的留白',
      body: contradiction
        ? `${contradictionText}。你的主偏好没有失效，只是被${override}截胡；这比“坚持喜欢什么”更能说明你怎么做决定。`
        : `你会用 Both 保留可能性，也会用 Neither 拒绝勉强；你的边界不在“喜欢/不喜欢”，而在“这个选项值不值得我现在做决定”。`,
      roundRefs: contradiction ? [contradiction.round] : key ? [key.round] : [],
    },
    claims,
    experiment: `未来 7 天，买一个和你本命风格相反的水果，只买一个；记录你是真的不喜欢，还是只是没在熟悉的位置遇到它。`,
    shareCard: {
      title: `${champion.nameZh || champion.name}型：${top}`,
      subtitle: `${context.total} 轮之后，你的味觉比你以为的更有边界。`,
      tags: context.topLabels.slice(0, 3),
    },
    citations: claims
      .flatMap((claim) => claim.citationIds.map((id) => citations[id - 1]))
      .filter((item, index, list) => item && list.findIndex((other) => other?.url === item.url) === index),
    caveat: '报告基于你的选择与知乎内容归纳，属于趣味文学隐喻，不构成心理学或性格评估。',
    takeaways: claims.map((claim) => claim.text),
  };
}
