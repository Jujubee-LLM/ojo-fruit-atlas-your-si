import assert from 'node:assert/strict';
import * as apiModule from '../../api/ai-report.ts';

const handler: any =
  (apiModule as any).default?.default ??
  (apiModule as any).default ??
  (apiModule as any)['module.exports']?.default;
import * as dataModule from '../../api/_data/report-data';

const data: any =
  (dataModule as any).default?.default ??
  (dataModule as any).default ??
  dataModule;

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

function geminiResponse(report: any) {
  return {
    candidates: [{ content: { parts: [{ text: JSON.stringify(report) }] } }],
  };
}

async function call(body: any, remote: string) {
  const m = mockResponse();
  await handler({ method: 'POST', headers: {}, body, socket: { remoteAddress: remote } }, m.res);
  return m.get();
}

async function main() {
  const originalFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.AI_REPORT_PROVIDER = 'gemini';

  const apple = (data.fruits as any).apple;
  const quote = apple.citations[0].excerpt.trim().slice(0, 16);
  const validReport = {
    headline: '稳定可靠的熟悉感',
    summary: '你更看重熟悉、可靠、能长期相处的关系，这与你在对决中反复选择苹果一致。',
    claims: [{ text: '你更看重熟悉、可靠的关系。', citationIds: [1], quote }],
    caveat: '仅供趣味参考。',
  };
  globalThis.fetch = (async () => new Response(JSON.stringify(geminiResponse(validReport)), { status: 200 })) as any;

  const body = {
    championId: 'apple',
    runnerUpId: 'peach',
    selectedFruits: ['apple', 'pear', 'peach', 'grape'],
    comparisons: [{ round: 1, pair: ['apple', 'peach'], choice: 'A' }],
  };
  const okOut = await call(body, 'test-valid');
  assert.equal(okOut.statusCode, 200);
  assert.equal(okOut.body.ok, true);
  assert.equal(okOut.body.report.claims.length, 1);
  assert.equal(okOut.body.report.citations.length, 1);
  assert.equal(okOut.body.report.takeaways[0], validReport.claims[0].text);
  console.log('PASS: valid claim with verbatim quote');

  // 1) quote 不在引用原文里 → claim 被丢弃 → 回退
  const badReport = {
    headline: '测试',
    summary: '这段总结不应该被放行。',
    claims: [{ text: '这是一条没有依据的判断。', citationIds: [1], quote: '完全不存在的引用句子' }],
    caveat: '测试。',
  };
  globalThis.fetch = (async () => new Response(JSON.stringify(geminiResponse(badReport)), { status: 200 })) as any;
  const badOut = await call({ ...body, championId: 'pear', runnerUpId: 'peach' }, 'test-bad');
  assert.equal(badOut.body.ok, false);
  assert.equal(badOut.body.reason, 'generation_failed');
  assert.ok(badOut.body.fallback);
  console.log('PASS: ungrounded quote falls back');

  // 2) 非法 citationId → 回退
  const badIdReport = {
    headline: '测试',
    summary: '测试总结。',
    claims: [{ text: '测试判断。', citationIds: [99], quote }],
    caveat: '测试。',
  };
  globalThis.fetch = (async () => new Response(JSON.stringify(geminiResponse(badIdReport)), { status: 200 })) as any;
  const badIdOut = await call({ ...body, championId: 'grape', runnerUpId: 'peach' }, 'test-bad-id');
  assert.equal(badIdOut.body.ok, false);
  console.log('PASS: invalid citation id falls back');

  globalThis.fetch = originalFetch;
  console.log('ALL AI REPORT PIPELINE TESTS PASSED');
}

main().catch((error) => {
  console.error('AI report test failed:', error);
  process.exitCode = 1;
});
