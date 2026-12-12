import React, { useState } from 'react';
import { Sparkles, Loader2, RefreshCw, Copy, Check, ArrowUpRight } from 'lucide-react';
import { AI_REPORT_ENDPOINT } from '@/config';
import { buildLocalDeepReport } from '@/lib/deepReport';

export type AiReportPayload = {
  championId: string;
  runnerUpId?: string | null;
  selectedFruits: string[];
  comparisons: Array<{ round: number; pair: [string, string]; choice: string }>;
};

type Citation = { url: string; title?: string; author?: string; excerpt?: string };
type AiReport = {
  version?: number;
  verdict?: string;
  headline?: string;
  summary: string;
  sections?: Array<{ title: string; body: string }>;
  tension?: { title: string; body: string; roundRefs?: number[] };
  claims?: Array<{ text: string; quote: string; citationIds: number[]; roundRefs?: number[] }>;
  experiment?: string;
  shareCard?: { title: string; subtitle: string; tags: string[] };
  takeaways?: string[];
  citations: Citation[];
  caveat: string;
};

function RoundTags({ rounds }: { rounds?: number[] }) {
  if (!rounds?.length) return null;
  return (
    <span className="inline-flex gap-1 align-middle">
      {rounds.slice(0, 4).map((round) => (
        <span
          key={round}
          className="px-1.5 py-0.5 rounded-full border border-[var(--border-color)]/40 text-[9px] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]"
        >
          第{round}轮
        </span>
      ))}
    </span>
  );
}

function ShareCard({ report }: { report: AiReport }) {
  const [copied, setCopied] = useState(false);
  const card = report.shareCard;
  if (!card) return null;
  const text = [report.verdict, card.subtitle, card.tags.map((tag) => `#${tag}`).join(' '), '— 果相图鉴']
    .filter(Boolean)
    .join('\n');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-4 rounded-sm border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/[0.04] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
            Share Card
          </p>
          <p className="mt-1 font-[family-name:var(--font-family-display)] text-base text-[var(--accent-primary)] font-semibold">
            {card.title}
          </p>
          <p className="mt-1 text-xs text-[var(--text-primary)]/80 leading-relaxed font-[family-name:var(--font-family-body)]">
            {card.subtitle}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {card.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full border border-[var(--accent-primary)]/30 text-[10px] text-[var(--accent-primary)]"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={copy}
          className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--border-color)]/50 text-[10px] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)]/50 transition-colors"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? '已复制' : '复制'}
        </button>
      </div>
    </div>
  );
}

function ReportBody({ report, fallback }: { report: AiReport; fallback: boolean }) {
  const isV2 = Array.isArray(report.sections) && report.sections.length > 0;
  return (
    <div className="w-full text-left border border-[var(--border-color)]/50 bg-[var(--background-surface)]/70 rounded-sm p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.15em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
        <span className="inline-flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" />
          专属深度报告
        </span>
        {fallback && (
          <span className="text-[9px] normal-case tracking-normal text-[var(--text-secondary)]">基础版</span>
        )}
      </div>

      <h3 className="mt-2 font-[family-name:var(--font-family-display)] text-lg sm:text-xl text-[var(--accent-primary)] font-semibold leading-snug">
        {report.verdict || report.headline}
      </h3>
      <p className="mt-2 text-sm text-[var(--text-primary)]/90 leading-relaxed font-[family-name:var(--font-family-body)] whitespace-pre-line">
        {report.summary}
      </p>

      {isV2 ? (
        <>
          <div className="mt-4 space-y-3">
            {report.sections!.map((section, idx) => (
              <div key={idx} className="border-l-2 border-[var(--accent-secondary)]/30 pl-3">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
                  {section.title}
                </p>
                <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-primary)]/85 leading-relaxed font-[family-name:var(--font-family-body)]">
                  {section.body}
                </p>
              </div>
            ))}
          </div>

          {report.tension && (
            <div className="mt-4 rounded-sm border border-[var(--accent-tertiary)]/25 bg-[var(--accent-tertiary)]/[0.04] p-3">
              <div className="flex items-center gap-2">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
                  {report.tension.title}
                </p>
                <RoundTags rounds={report.tension.roundRefs} />
              </div>
              <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-primary)]/85 leading-relaxed font-[family-name:var(--font-family-body)]">
                {report.tension.body}
              </p>
            </div>
          )}

          {report.claims && report.claims.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
                具体观察
              </p>
              {report.claims.map((claim, idx) => (
                <div key={idx} className="text-xs text-[var(--text-primary)]/85 leading-relaxed">
                  <div className="flex items-start gap-1.5">
                    <span className="text-[var(--accent-secondary)]">·</span>
                    <span className="flex-1">
                      {claim.text} <RoundTags rounds={claim.roundRefs} />
                    </span>
                  </div>
                  <p className="mt-0.5 ml-3 text-[10px] text-[var(--text-secondary)]/80 italic">
                    “{claim.quote}”
                  </p>
                </div>
              ))}
            </div>
          )}

          {report.experiment && (
            <div className="mt-4 border-t border-[var(--border-color)]/25 pt-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
                7 天实验
              </p>
              <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-primary)]/85 leading-relaxed font-[family-name:var(--font-family-body)]">
                {report.experiment}
              </p>
            </div>
          )}

          <ShareCard report={report} />
        </>
      ) : (
        report.takeaways &&
        report.takeaways.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {report.takeaways.map((item, idx) => (
              <li key={idx} className="flex gap-2 text-xs text-[var(--text-primary)]/85 leading-relaxed">
                <span className="text-[var(--accent-secondary)]">·</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )
      )}

      {report.citations.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[var(--border-color)]/25 space-y-2">
          <div className="text-[10px] uppercase tracking-[0.15em] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
            引用来源
          </div>
          {report.citations.map((citation) => (
            <a
              key={citation.url}
              href={citation.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-1 text-xs text-[var(--text-primary)]/80 hover:text-[var(--accent-primary)] leading-relaxed"
            >
              <span className="flex-1">
                <span className="font-medium">{citation.title || '知乎内容'}</span>
                {citation.author ? ` — ${citation.author}` : ''}
              </span>
              <ArrowUpRight className="w-3 h-3 mt-0.5 shrink-0 opacity-60" />
            </a>
          ))}
        </div>
      )}

      {report.caveat && (
        <p className="mt-3 text-[10px] text-[var(--border-color)] font-[family-name:var(--font-family-caption)] italic">
          {report.caveat}
        </p>
      )}
    </div>
  );
}

function AiReportInner({ payload }: { payload: AiReportPayload }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [report, setReport] = useState<AiReport | null>(null);
  const [fallback, setFallback] = useState(false);

  const generate = async () => {
    const local = buildLocalDeepReport(payload) as AiReport;
    if (!AI_REPORT_ENDPOINT) {
      setReport(local);
      setFallback(false);
      setStatus('done');
      return;
    }
    setStatus('loading');
    setFallback(false);
    try {
      const res = await fetch(AI_REPORT_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json?.ok && json.report) {
        setReport(json.report as AiReport);
        setStatus('done');
      } else {
        setReport(local);
        setStatus('done');
      }
    } catch {
      setReport(local);
      setStatus('done');
    }
  };

  if (status === 'done' && report) {
    return <ReportBody report={report} fallback={fallback} />;
  }

  return (
    <div className="w-full text-left border border-[var(--border-color)]/40 bg-[var(--background-surface)]/50 rounded-sm p-4">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
        <Sparkles className="w-3.5 h-3.5" />
        专属深度报告
      </div>
      <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed font-[family-name:var(--font-family-body)]">
        基于你的全部对决过程与知乎内容，写一份只属于你的味觉人格观察。
      </p>
      {status === 'error' && (
        <p className="mt-1.5 text-[11px] text-[var(--accent-tertiary)]">深度报告暂时不可用，请稍后重试。</p>
      )}
      <button
        type="button"
        onClick={generate}
        disabled={status === 'loading'}
        className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--accent-primary)] text-[var(--accent-primary)] text-xs font-[family-name:var(--font-family-button)] hover:bg-[var(--accent-primary)] hover:text-[var(--text-inverse)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {status === 'loading' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            正在生成…
          </>
        ) : status === 'error' ? (
          <>
            <RefreshCw className="w-4 h-4" />
            重新生成
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            生成我的专属深度报告
          </>
        )}
      </button>
    </div>
  );
}

export function AiReportSection({ payload }: { payload: AiReportPayload }) {
  return <AiReportInner payload={payload} />;
}
