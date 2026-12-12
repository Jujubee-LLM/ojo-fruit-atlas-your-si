import raw from '@/data/zhihu-insights.json';
import fruitNotes from '@/data/zhihu-fruit-notes.json';
import knowledgeMeta from '@/data/zhihu-knowledge-meta.json';
import fruitPortraits from '@/data/zhihu-fruit-portraits.json';

export type ZhihuInsight = {
  kind: 'article' | 'answer';
  title: string;
  author: string;
  excerpt: string;
  url: string;
  votes: number;
  /** 该条内容同时提到多种水果（非专门讲本命水果）。 */
  multiFruit?: boolean;
};

type RawAnswer = { url: string; questionUrl?: string; excerpt: string; fruits: string[] };
type RawArticle = {
  title: string;
  author: string;
  excerpt: string;
  url: string;
  votes: number;
  fruits: string[];
};

const data = raw as {
  source: string;
  note: string;
  answers: RawAnswer[];
  articles: RawArticle[];
};

const toInsight = (article: RawArticle, multiFruit = false): ZhihuInsight => ({
  kind: 'article',
  title: article.title,
  author: article.author,
  excerpt: article.excerpt,
  url: article.url,
  votes: article.votes,
  multiFruit,
});

const toAnswerInsight = (answer: RawAnswer, multiFruit = false): ZhihuInsight => ({
  kind: 'answer',
  title: '',
  author: '',
  excerpt: answer.excerpt,
  url: answer.url,
  votes: 0,
  multiFruit,
});

export const zhihuInsights = data;

export const getFeaturedInsights = (limit = 3): ZhihuInsight[] => {
  const articles = data.articles.map((item) => toInsight(item));
  const answers = data.answers.map((item) => toAnswerInsight(item));
  return [...articles, ...answers].slice(0, limit);
};

export const getInsightsForFruit = (fruitId: string, limit = 2): ZhihuInsight[] => {
  const articles = data.articles.filter((item) => item.fruits.includes(fruitId)).map((item) => toInsight(item));
  const answers = data.answers.filter((item) => item.fruits.includes(fruitId)).map((item) => toAnswerInsight(item));
  return [...articles, ...answers].slice(0, limit);
};

// 多个水果（如对决双方）合并取摘录；优先“更聚焦该水果”的内容，没有匹配时回退精选。
export const getInsightsForFruits = (fruitIds: string[], limit = 2): ZhihuInsight[] => {
  const ids = new Set(fruitIds.filter(Boolean));

  const PERSONALITY_HINTS = [
    '性格', '人格', '心理', '测试', '喜欢', '偏爱', '温柔', '开朗', '随和',
    '热情', '细腻', '敏感', '理性', '浪漫', '直接', '认真',
  ];
  const TASTE_HINTS = [
    '清甜', '好吃', '口感', '多汁', '香甜', '酸甜', '水分', '果肉', '脆', '软糯',
    '香气', '味道', '甜', '酸',
  ];

  const textOf = (item: RawArticle | RawAnswer) =>
    'title' in item ? `${item.title} ${item.excerpt}` : item.excerpt;
  const countHits = (text: string, hints: string[]) => hints.reduce((n, h) => n + (text.includes(h) ? 1 : 0), 0);

  const rank = (item: RawArticle | RawAnswer) => {
    const extra = item.fruits.filter((f) => !ids.has(f)).length;
    const mentions = item.fruits.filter((f) => ids.has(f)).length;
    const text = textOf(item);
    const isAnswer = !('title' in item);
    // 多水果提及的回答通常比泛水果文章更贴近真实体验，给予小幅加权。
    const answerBonus = isAnswer && extra > 0 ? 3 : 0;
    return (
      extra * 3 +
      item.fruits.length -
      mentions -
      countHits(text, PERSONALITY_HINTS) * 4 -
      countHits(text, TASTE_HINTS) * 2 -
      answerBonus
    );
  };

  const extraOf = (item: RawArticle | RawAnswer) => item.fruits.filter((f) => !ids.has(f)).length;
  const personalityOf = (item: RawArticle | RawAnswer) => countHits(textOf(item), PERSONALITY_HINTS);
  const tierOf = (item: RawArticle | RawAnswer, isAnswer: boolean) => {
    const extra = extraOf(item);
    const taste = countHits(textOf(item), TASTE_HINTS);
    // 0：专门讲该水果的人格内容，或专门描述该水果口感的内容
    if ((personalityOf(item) >= 3 && extra <= 1) || (extra === 0 && taste >= 2)) return 0;
    // 1：多水果回答，通常是真实体验/口感描述
    if (isAnswer) return 1;
    // 2：只讲该水果的文章
    if (extra === 0) return 2;
    // 3：泛水果文章
    return 3;
  };

  const candidates: Array<{ item: RawArticle | RawAnswer; rank: number; tier: number }> = [
    ...data.articles
      .filter((item) => item.fruits.some((f) => ids.has(f)))
      .map((item) => ({ item, rank: rank(item), tier: tierOf(item, false) })),
    ...data.answers
      .filter((item) => item.fruits.some((f) => ids.has(f)))
      .map((item) => ({ item, rank: rank(item), tier: tierOf(item, true) })),
  ];

  // A：没有相关引用就返回空，不再回退到无关的精选内容。
  if (candidates.length === 0) return [];

  candidates.sort((a, b) => a.tier - b.tier || a.rank - b.rank);
  return candidates.slice(0, limit).map(({ item }) => {
    const multiFruit = item.fruits.filter((f) => !ids.has(f)).length > 0;
    return 'title' in item
      ? toInsight(item as RawArticle, multiFruit)
      : toAnswerInsight(item as RawAnswer, multiFruit);
  });
};

export const getZhihuSearchUrl = (query: string): string =>
  `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(query)}`;

// 由知乎内容提炼的“口味印象”，用于补充水果人格信息（中间页不标来源）。
export const getFruitCommunityNote = (fruitId: string): string | null =>
  (fruitNotes as Record<string, string>)[fruitId] || null;

type ZhihuPortraitEntry = { knowledgeCount: number; basis: string; portrait: string };
export type ZhihuPortrait = { text: string; basis: string };

// 由知乎内容归纳的“知乎画像”，作为口味印象之外的补充，明确标注来源。
export const getFruitZhihuPortrait = (fruitId: string): ZhihuPortrait | null => {
  const entry = (fruitPortraits as { portraits: Record<string, ZhihuPortraitEntry> }).portraits[fruitId];
  return entry ? { text: entry.portrait, basis: entry.basis || 'personality' } : null;
};

// 按 basis 显示不同标签：手写画像统一算“知乎画像”，模板生成算“口味延伸”。
export const getZhihuPortraitLabel = (basis: string): string => {
  if (basis === 'taste') return '知乎口味延伸：';
  return '知乎画像（来自知乎）：';
};

export const getZhihuPortraitStats = () => ({
  total: Object.keys((fruitPortraits as { portraits: Record<string, ZhihuPortraitEntry> }).portraits).length,
  source: (fruitPortraits as { source?: string }).source || '知乎',
});

export const getInsightStats = () => ({
  total: data.answers.length + data.articles.length,
  answers: data.answers.length,
  articles: data.articles.length,
});

// 全量知识库统计（330 条：312 回答 + 18 文章），用于首页说明。
export const getKnowledgeStats = () => knowledgeMeta;
