import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import * as apiModule from '../../api/ai-report.ts';
import { fruitsData } from '../src/stores/fruitsData';

const handler: any =
  (apiModule as any).default?.default ??
  (apiModule as any).default ??
  (apiModule as any)['module.exports']?.default;

function installCliFetch() {
  const cli =
    process.env.ZHIHU_CLI ||
    join(homedir(), 'Library', 'Application Support', 'zhihu-cli', 'current', 'zhihu-cli');
  if (!existsSync(cli)) {
    throw new Error(`zhihu-cli not found at ${cli}; set ZHIHU_CLI`);
  }
  const realFetch = globalThis.fetch;
  const cliEnv = { ...process.env };
  delete cliEnv.ZHIHU_ACCESS_SECRET;
  globalThis.fetch = (async (url: any, init: any) => {
    if (String(url).includes('developer.zhihu.com/v1/chat/completions')) {
      const dir = mkdtempSync(join(tmpdir(), 'zhihu-eval-'));
      const file = join(dir, 'body.json');
      try {
        writeFileSync(file, String(init?.body || '{}'));
        if (process.env.EVAL_DEBUG === '1') console.error('[cli] request', String(url));
        const out = execFileSync(
          cli,
          ['http', 'request', '--method', 'POST', '--url', String(url), '--body-file', file, '--timeout', '90s'],
          { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, timeout: 95000, env: cliEnv }
        );
        let parsed: any;
        try {
          parsed = JSON.parse(out);
        } catch (error) {
          if (process.env.EVAL_DEBUG === '1') console.error('[cli] bad output', out.slice(0, 1000));
          throw error;
        }
        if (process.env.EVAL_DEBUG === '1') {
          console.error('[cli] status', parsed.http_status, JSON.stringify(parsed.body).slice(0, 4000));
        }
        return new Response(JSON.stringify(parsed.body), {
          status: Number(parsed.http_status) || 502,
          headers: { 'content-type': 'application/json' },
        });
      } catch (error: any) {
        const raw = String(error?.stdout || '');
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (process.env.EVAL_DEBUG === '1') {
              console.error('[cli] status', parsed.http_status, JSON.stringify(parsed.body).slice(0, 4000));
            }
            return new Response(JSON.stringify(parsed.body), {
              status: Number(parsed.http_status) || 502,
              headers: { 'content-type': 'application/json' },
            });
          } catch {
            // fall through
          }
        }
        if (process.env.EVAL_DEBUG === '1') {
          console.error('[cli] failed', error?.message || error, String(error?.stderr || '').slice(0, 1000));
        }
        throw error;
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
    return realFetch(url, init);
  }) as any;
}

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
  if (process.env.EVAL_USE_CLI === '1') {
    process.env.ZHIHU_ACCESS_SECRET = process.env.ZHIHU_ACCESS_SECRET || 'cli-auth';
    process.env.AI_REPORT_PROVIDER = process.env.AI_REPORT_PROVIDER || 'zhihu';
    installCliFetch();
  }
  if (!process.env.ZHIHU_ACCESS_SECRET && !process.env.GEMINI_API_KEY) {
    console.log('SKIPPED: set ZHIHU_ACCESS_SECRET or GEMINI_API_KEY to run the AI report evaluation.');
    return;
  }
  const limit = Number(process.env.EVAL_LIMIT || 20);
  const offset = Number(process.env.EVAL_START || 0);
  const cases = buildCases(offset + limit).slice(offset);
  const delayMs = Number(process.env.EVAL_DELAY_MS || 0);
  let samplePrinted = false;

  let ok = 0;
  let fallback = 0;
  let claims = 0;
  let citations = 0;
  let personalized = 0;
  let latency = 0;
  let sections = 0;
  let claimsWithRounds = 0;
  let tensions = 0;
  let shareCards = 0;
  let generic = 0;
  let chars = 0;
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
      sections += Array.isArray(report.sections) ? report.sections.length : 0;
      claimsWithRounds += Array.isArray(report.claims)
        ? report.claims.filter((claim: any) => Array.isArray(claim.roundRefs) && claim.roundRefs.length > 0).length
        : 0;
      tensions += report.tension ? 1 : 0;
      shareCards += report.shareCard ? 1 : 0;
      const text = `${report.verdict || report.headline || ''}\n${report.summary || ''}\n${(report.sections || []).map((s: any) => s.body).join('\n')}\n${report.tension?.body || ''}\n${(report.claims || []).map((c: any) => c.text).join('\n')}`;
      chars += text.length;
      generic += ['温柔','顾家','务实','善良','敏感','坚强','独立','完美主义','热爱生活','内心丰富','注重细节','有责任心','向往自由','追求稳定','慢热','佛系','自律','情绪稳定','安全感','重感情']
        .reduce((count, word) => count + (text.split(word).length - 1), 0);
      if (process.env.EVAL_SHOW === '1' && !samplePrinted) {
        samplePrinted = true;
        console.log('--- SAMPLE ---\n' + JSON.stringify(report, null, 2));
      }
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
    if (delayMs > 0 && i < cases.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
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
    avgSectionsPerReport: ok ? Number((sections / ok).toFixed(2)) : 0,
    claimsWithRoundsRate: claims ? Number((claimsWithRounds / claims).toFixed(3)) : 0,
    tensionRate: ok ? Number((tensions / ok).toFixed(3)) : 0,
    shareCardRate: ok ? Number((shareCards / ok).toFixed(3)) : 0,
    avgGenericWords: ok ? Number((generic / ok).toFixed(2)) : 0,
    avgReportChars: ok ? Math.round(chars / ok) : 0,
    personalizationRate: ok ? Number((personalized / ok).toFixed(3)) : 0,
    avgLatencyMs: n ? Math.round(latency / n) : 0,
    provider: process.env.AI_REPORT_PROVIDER || 'auto',
    failures,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (fallback > 0) process.exitCode = 1;
}

main();
