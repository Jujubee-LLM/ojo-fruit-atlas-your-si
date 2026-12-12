import React, { useState } from 'react';
import { Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { AI_REPORT_ENDPOINT } from '@/config';

export type AiReportPayload = {
  championId: string;
  runnerUpId?: string | null;
  selectedFruits: string[];
  comparisons: Array<{ round: number; pair: [string, string]; choice: string }>;
};

type AiReport = {
  headline: string;
  summary: string;
  takeaways: string[];
  citations: Array<{ url: string; title: string; author: string; excerpt: string }>;
  caveat: string;
};

function AiReportInner({ payload }: { payload: AiReportPayload }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [report, setReport] = useState<AiReport | null>(null);

  const generate = async () => {
    setStatus('loading');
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
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  if (status === 'done' && report) {
    return (
      <div className="w-full text-left border border-[var(--border-color)]/50 bg-[var(--background-surface)]/70 rounded-sm p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
          <Sparkles className="w-3.5 h-3.5" />
          专属 AI 报告
        </div>
        <h3 className="mt-2 font-[family-name:var(--font-family-display)] text-lg sm:text-xl text-[var(--accent-primary)] font-semibold">
          {report.headline}
        </h3>
        <p className="mt-2 text-sm text-[var(--text-primary)]/90 leading-relaxed font-[family-name:var(--font-family-body)] whitespace-pre-line">
          {report.summary}
        </p>
        {report.takeaways.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {report.takeaways.map((item, idx) => (
              <li key={idx} className="flex gap-2 text-xs text-[var(--text-primary)]/85 leading-relaxed">
                <span className="text-[var(--accent-secondary)]">·</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
        {report.citations.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[var(--border-color)]/25 space-y-2">
            <div className="text-[10px] uppercase tracking-[0.15em] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
              引用来源
            </div>
            {report.citations.map((c) => (
              <a
                key={c.url}
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs text-[var(--text-primary)]/80 hover:text-[var(--accent-primary)] leading-relaxed"
              >
                <span className="font-medium">{c.title || '知乎内容'}</span>
                {c.author ? ` — ${c.author}` : ''}
                <span className="text-[var(--text-secondary)]"> ↗</span>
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

  return (
    <div className="w-full text-left border border-[var(--border-color)]/40 bg-[var(--background-surface)]/50 rounded-sm p-4">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] text-[var(--accent-tertiary)] font-[family-name:var(--font-family-caption)]">
        <Sparkles className="w-3.5 h-3.5" />
        专属 AI 报告
      </div>
      <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed font-[family-name:var(--font-family-body)]">
        基于你的对决过程与知乎内容，生成一份只属于你的味觉人格解读。
      </p>
      {status === 'error' && (
        <p className="mt-1.5 text-[11px] text-[var(--accent-tertiary)]">AI 报告暂时不可用，已为你保留基础报告。</p>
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
            生成我的专属 AI 报告
          </>
        )}
      </button>
    </div>
  );
}

export function AiReportSection({ payload }: { payload: AiReportPayload }) {
  if (!AI_REPORT_ENDPOINT) return null;
  return <AiReportInner payload={payload} />;
}
