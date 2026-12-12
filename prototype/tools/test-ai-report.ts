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
  process.env.AI_REPORT_TWO_PASS = '0';

  const apple = (data.fruits as any).apple;
  const topCitation = apple.citations.slice().sort((a: any, b: any) => (b.votes || 0) - (a.votes || 0))[0];
  const quote = topCitation.excerpt.trim().slice(0, 16);
  const validReport = {
    verdict: '熟悉感优先，但不拒绝惊喜',
    summary: '第1轮你选苹果，第3轮又放弃苹果；你要的不是刺激，是可控的熟悉感。你对熟悉的要求，比你以为的更有边界。',
    sections: [
      { title: '你的取舍算法', body: '第1轮和第2轮你都把票投给苹果，但在第3轮你转向葡萄：你不是只会选安全牌，你在给惊喜留一个位置，也在测试自己的边界。' },
      { title: '你真正保护的东西', body: '你保护的是熟悉的质地和稳定的甜度，而不是某一种水果本身；这让你在陌生选项面前仍然有判断标准。' },
      { title: '你的反常识点', body: '你拒绝被“更甜”说服，却愿意为一次新鲜感破例；你的反常识点是，你并不排斥新，只是不接受被推销。' },
    ],
    tension: { title: '你的边界', body: '第3轮你没有继续选苹果，而是转向葡萄；这说明熟悉感是默认值，不是硬性规定。', roundRefs: [3] },
    claims: [
      { text: '你在前两轮把熟悉感放在甜度前面。', citationIds: [1,2,3,4,5,6,7,8], quote, roundRefs: [1] },
      { text: '你在第3轮给新鲜感留了位置。', citationIds: [1,2,3,4,5,6,7,8], quote, roundRefs: [3] },
    ],
    experiment: '下次买水果时，选一个你没吃过的品种，只买一个。',
    shareCard: { title: '苹果型：熟悉感优先', subtitle: '你要的是可控的惊喜。', tags: ['熟悉感', '稳定', '留白'] },
    caveat: '仅供趣味参考。',
  };
  globalThis.fetch = (async () => new Response(JSON.stringify(geminiResponse(validReport)), { status: 200 })) as any;

  const body = {
    championId: 'apple',
    runnerUpId: 'peach',
    selectedFruits: ['apple', 'pear', 'peach', 'grape'],
    comparisons: [
      { round: 1, pair: ['apple', 'peach'], choice: 'A' },
      { round: 2, pair: ['apple', 'pear'], choice: 'A' },
      { round: 3, pair: ['apple', 'grape'], choice: 'B' },
      { round: 4, pair: ['peach', 'pear'], choice: 'Both' },
    ],
  };
  const okOut = await call(body, 'test-valid');
  assert.equal(okOut.statusCode, 200);
  assert.equal(okOut.body.ok, true);
  assert.equal(okOut.body.report.claims.length, 2);
  assert.ok(okOut.body.report.citations.length >= 1);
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
