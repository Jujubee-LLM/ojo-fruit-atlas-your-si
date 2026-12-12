import * as apiModule from '../../api/ai-report.ts';

const handler: any =
  (apiModule as any).default?.default ??
  (apiModule as any).default ??
  (apiModule as any)['module.exports']?.default;
import { fruitsData } from '../src/stores/fruitsData';

type Case = {
  championId: string;
  runnerUpId: string | null;
  selectedFruits: string[];
  comparisons: Array<{ round: number; pair: [string, string]; choice: 'A' | 'B' | 'Both' | 'Neither' | 'Skip' }>;
};

function mockResponse() {
  let statusCode = 0;
  let body: any;
  const res: any = {
    setHeader() {},
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(value: any) {
      body = value;
      return res;
    },
    end() {
      return res;
    },
  };
  return { res, get: () => ({ statusCode, body }) };
}

function buildCases(limit: number): Case[] {
  const ids = fruitsData.map((f) => f.id);
  const cases: Case[] = [];
  for (let i = 0; i < limit; i += 1) {
    const championId = ids[i % ids.length];
    const runnerUpId = ids[(i * 7 + 3) % ids.length];
    if (runnerUpId === championId) continue;
    const selectedFruits = [
      ids[(i * 3 + 1) % ids.length],
      ids[(i * 3 + 2) % ids.length],
      ids[(i * 3 + 3) % ids.length],
      ids[(i * 3 + 4) % ids.length],
    ];
    const choices: Case['comparisons'][number]['choice'][] = ['A', 'B', 'Both', 'Neither', 'Skip'];
    const comparisons = Array.from({ length: 6 }, (_, k) => ({
      round: k + 1,
      pair: [ids[(i + k) % ids.length], ids[(i + k + 5) % ids.length]] as [string, string],
      choice: choices[(i + k) % choices.length],
    }));
    cases.push({ championId, runnerUpId, selectedFruits, comparisons });
  }
  return cases;
}

async function main() {
  if (!process.env.ZHIHU_ACCESS_SECRET && !process.env.GEMINI_API_KEY) {
    console.log('SKIPPED: set ZHIHU_ACCESS_SECRET or GEMINI_API_KEY to run the AI report evaluation.');
    return;
  }
  const limit = Number(process.env.EVAL_LIMIT || 20);
  const cases = buildCases(limit);

  let ok = 0;
  let fallback = 0;
  let claims = 0;
  let citations = 0;
  let personalized = 0;
  let latency = 0;
  const failures: any[] = [];

  for (let i = 0; i < cases.length; i += 1) {
    const c = cases[i];
    const m = mockResponse();
    const started = Date.now();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: c,
        socket: { remoteAddress: `eval-${i}` },
      },
      m.res
    );
    latency += Date.now() - started;
    const out = m.get().body || {};
    const report = out.report;
    if (out.ok && report) {
      ok += 1;
      const cs = Array.isArray(report.claims) ? report.claims.length : 0;
      claims += cs;
      citations += Array.isArray(report.citations) ? report.citations.length : 0;
      const text = `${report.headline || ''}\n${report.summary || ''}\n${(report.takeaways || []).join('\n')}`;
      const champion = fruitsData.find((f) => f.id === c.championId);
      const runner = fruitsData.find((f) => f.id === c.runnerUpId);
      if (
        (champion && (text.includes(champion.nameZh) || text.includes(champion.name))) ||
        (runner && (text.includes(runner.nameZh) || text.includes(runner.name))) ||
        /第\d+轮/.test(text)
      ) {
        personalized += 1;
      }
    } else {
      fallback += 1;
      failures.push({ case: i, reason: out.reason || 'unknown' });
    }
  }

  const n = cases.length;
  const summary = {
    cases: n,
    ok,
    fallback,
    okRate: n ? Number((ok / n).toFixed(3)) : 0,
    avgClaimsPerReport: ok ? Number((claims / ok).toFixed(2)) : 0,
    avgCitationsPerReport: ok ? Number((citations / ok).toFixed(2)) : 0,
    personalizationRate: ok ? Number((personalized / ok).toFixed(3)) : 0,
    avgLatencyMs: n ? Math.round(latency / n) : 0,
    provider: process.env.AI_REPORT_PROVIDER || 'auto',
    failures,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (fallback > 0) process.exitCode = 1;
}

main();
