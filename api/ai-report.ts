import { createHash } from 'node:crypto';
import rawReportData from './_data/zhihu-report-data.json';

const reportData: any = (rawReportData as any)?.fruits
  ? rawReportData
  : (rawReportData as any)?.default ?? rawReportData;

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
};

type Claim = { text: string; quote: string; citationIds: number[] };
type Report = {
  headline: string;
  summary: string;
  takeaways: string[];
  citations: Citation[];
  caveat: string;
  claims: Claim[];
};

const CITATION_LIMIT = 6;
const CACHE_TTL_MS = 10 * 60 * 1000;
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 1000;

const cache = new Map<string, { at: number; report: Report; meta: any }>();
const rate = new Map<string, { count: number; reset: number }>();

function cors(res: any) {
  res.setHeader('Access-Control-Allow-Origin', process.env.AI_REPORT_ALLOW_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
}

function sanitize(payload: Payload) {
  const comparisons = Array.isArray(payload.comparisons)
    ? payload.comparisons.slice(-24).map((c) => ({
        round: Number(c.round) || 0,
        pair: Array.isArray(c.pair) ? [String(c.pair[0]), String(c.pair[1])] : ['', ''],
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

function buildContext(data: any, championId: string, runnerUpId: string | null) {
  const champion = data.fruits?.[championId] || null;
  const runnerUp = runnerUpId ? data.fruits?.[runnerUpId] || null : null;
  const citations: Citation[] = [];
  const seen = new Set<string>();
  for (const fruit of [champion, runnerUp]) {
    if (!fruit) continue;
    for (const c of fruit.citations || []) {
      if (!c?.url || seen.has(c.url)) continue;
      seen.add(c.url);
      citations.push({
        title: c.title || undefined,
        author: c.author || undefined,
        excerpt: String(c.excerpt || '').slice(0, 260),
        url: c.url,
      });
      if (citations.length >= CITATION_LIMIT) break;
    }
    if (citations.length >= CITATION_LIMIT) break;
  }
  return { champion, runnerUp, citations };
}

function normalize(text: string) {
  return String(text || '')
    .replace(/\s+/g, '')
    .replace(/[，。！？、；：""''（）()《》【】\[\]…—\-.,!?;:'"`~·]/g, '')
    .toLowerCase();
}

function quoteGrounded(quote: string, excerpts: string[]) {
  const q = normalize(quote);
  if (q.length < 6) return false;
  return excerpts.some((e) => normalize(e).includes(q));
}

function fallback(data: any, championId: string): Report | null {
  const fruit = data.fruits?.[championId];
  if (!fruit) return null;
  const portrait = fruit.portrait?.text ? `${fruit.portrait.text}` : '';
  const note = fruit.note ? `口味印象：${fruit.note}` : '';
  return {
    headline: '你的味觉正在确认它的答案',
    summary:
      `${portrait}${portrait && note ? '\n\n' : ''}${note}`.trim() ||
      '你的选择已经给出了一个方向，继续凭直觉走完这场对决，答案会更清晰。',
    takeaways: [],
    citations: [],
    caveat: '水果性格描述为趣味文学隐喻，不构成心理学或性格评估。',
    claims: [],
  };
}

function validateReport(raw: any, citations: Citation[]): Report | null {
  if (!raw || typeof raw !== 'object') return null;
  const headline = String(raw.headline || '').slice(0, 24);
  const summary = String(raw.summary || '').slice(0, 420);
  if (!headline || !summary) return null;

  const claims: Claim[] = [];
  const rawClaims = Array.isArray(raw.claims) ? raw.claims.slice(0, 4) : [];
  for (const item of rawClaims) {
    if (!item || typeof item !== 'object') continue;
    const text = String(item.text || '').slice(0, 90);
    const quote = String(item.quote || '').slice(0, 140);
    const ids: number[] = Array.isArray(item.citationIds)
      ? (item.citationIds as unknown[])
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= citations.length)
      : [];
    if (!text || ids.length === 0) continue;
    const excerpts = ids.map((i: number) => citations[i - 1]?.excerpt || '');
    if (!quoteGrounded(quote, excerpts)) continue;
    claims.push({ text, quote, citationIds: [...new Set(ids)] });
  }
  if (claims.length === 0) return null;

  const used = new Set<number>(claims.flatMap((c) => c.citationIds));
  const usedCitations = [...used].sort((a, b) => a - b).map((i) => citations[i - 1]).filter(Boolean);

  return {
    headline,
    summary,
    takeaways: claims.map((c) => c.text),
    citations: usedCitations,
    caveat: String(raw.caveat || '水果性格描述为趣味文学隐喻，不构成心理学或性格评估。').slice(0, 160),
    claims,
  };
}

async function fetchJson(url: string, init: RequestInit, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(
        JSON.stringify({ event: 'ai_provider_http_error', status: res.status, body: body.slice(0, 500) })
      );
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

function stripJson(text: string) {
  return String(text || '')
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
}

async function callZhihu(system: string, user: string) {
  const secret = process.env.ZHIHU_ACCESS_SECRET;
  if (!secret) return null;
  const model = process.env.ZHIHU_AI_MODEL || 'zhida-fast-1p5';
  const json: any = await fetchJson('https://developer.zhihu.com/v1/chat/completions', {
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
  }, 20000);
  const content = json?.choices?.[0]?.message?.content;
  if (!content) return null;
  try {
    return JSON.parse(stripJson(content));
  } catch {
    return null;
  }
}

async function callGemini(system: string, user: string) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
  const json: any = await fetchJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.6, responseMimeType: 'application/json' },
      }),
    },
    15000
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
    const ps = providers();
    res.status(200).json({
      ok: true,
      configured: ps.length > 0,
      providers: ps,
      zhihuModel: process.env.ZHIHU_AI_MODEL || 'zhida-fast-1p5',
      geminiModel: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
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
  const ip =
    String(forwarded || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  if (rateLimited(ip)) {
    res.status(429).json({ ok: false, error: 'rate_limited' });
    return;
  }

  const payload = sanitize((req.body || {}) as Payload);
  if (!payload.championId || !reportData.fruits?.[payload.championId]) {
    res.status(400).json({ ok: false, error: 'invalid_champion' });
    return;
  }

  const key = createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex');
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    res.status(200).json({ ok: true, report: cached.report, meta: { ...cached.meta, cached: true } });
    return;
  }

  const { champion, runnerUp, citations } = buildContext(
    reportData,
    payload.championId,
    payload.runnerUpId
  );

  const championName = champion?.nameZh || champion?.name || payload.championId;
  const runnerName = runnerUp?.nameZh || runnerUp?.name || '';
  const comparisonLines = payload.comparisons
    .map((c) => `第${c.round}轮：${c.pair.join(' vs ')} → ${c.choice}`)
    .join('\n');
  const evidenceText = citations
    .map((c, i) => `[${i + 1}] ${c.title || '知乎回答'}${c.author ? ` — ${c.author}` : ''}\n${c.excerpt}\n${c.url}`)
    .join('\n\n');

  const system =
    '你是「果相图鉴」的味觉人格撰稿人。只基于用户的选择和提供的知乎摘录写作，不要做心理诊断，不要编造引用，不要给医疗建议。' +
    '每一条 claim 都必须从对应引用摘录里原样复制一段 quote（6-40 字，不得改写），否则不要写这条 claim。输出严格 JSON。';
  const user = [
    `本命水果：${championName}`,
    runnerName ? `亚军：${runnerName}` : '',
    champion?.note ? `口味印象：${champion.note}` : '',
    champion?.portrait?.text ? `知乎画像：${champion.portrait.text}` : '',
    `最初选择：${payload.selectedFruits.join('、') || '（未知）'}`,
    `最近对决：\n${comparisonLines || '（无）'}`,
    `知乎摘录：\n${evidenceText || '（无）'}`,
    '',
    '请输出 JSON：',
    '{"headline":"不超过18字","summary":"120-220字，解释你为什么选它、你的取舍模式","claims":[{"text":"不超过60字的具体观察","citationIds":[1],"quote":"从对应摘录原样复制的6-40字"}],"caveat":"一句话免责声明"}',
    '最多 4 条 claims；citationIds 只能使用上面方括号里的编号。',
  ]
    .filter(Boolean)
    .join('\n');

  const start = Date.now();
  let report: Report | null = null;
  let provider = 'none';
  for (const p of providers()) {
    const raw = p === 'zhihu' ? await callZhihu(system, user) : await callGemini(system, user);
    const validated = validateReport(raw, citations);
    if (validated) {
      report = validated;
      provider = p;
      break;
    }
  }

  const latencyMs = Date.now() - start;
  if (!report) {
    const fb = fallback(reportData, payload.championId);
    console.log(JSON.stringify({ event: 'ai_report', ok: false, provider, latencyMs, fallback: Boolean(fb) }));
    res.status(200).json({
      ok: false,
      reason: providers().length === 0 ? 'not_configured' : 'generation_failed',
      fallback: fb,
      meta: { provider, latencyMs },
    });
    return;
  }

  const meta = { provider, latencyMs, claims: report.claims.length, cached: false };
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
