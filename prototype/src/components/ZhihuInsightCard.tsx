import React from 'react';
import type { ZhihuInsight } from '@/stores/zhihuInsights';

export function ZhihuInsightsSection({
  title = '知乎怎么说 · FROM ZHIHU',
  subtitle,
  insights,
}: {
  title?: string;
  subtitle?: string;
  insights: ZhihuInsight[];
}) {
  if (!insights.length) return null;
  return (
    <section className="w-full text-left">
      <div className="flex items-baseline justify-between mb-2">
        <div className="text-[11px] uppercase tracking-[0.15em] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
          {title}
        </div>
        {subtitle && (
          <span className="text-[10px] text-[var(--border-color)] font-[family-name:var(--font-family-caption)]">
            {subtitle}
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {insights.map((insight) => (
          <ZhihuInsightCard key={insight.url} insight={insight} />
        ))}
      </div>
    </section>
  );
}

export function ZhihuInsightCard({ insight }: { insight: ZhihuInsight }) {
  return (
    <a
      href={insight.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block border border-[var(--border-color)]/50 bg-[var(--background-surface)]/70 rounded-sm p-3.5 transition-colors hover:border-[var(--accent-primary)]/60"
    >
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
        <span>知乎 · {insight.kind === 'article' ? '文章' : '回答'}</span>
        {insight.kind === 'article' && insight.votes > 0 && <span>赞同 {insight.votes}</span>}
      </div>

      {insight.title && (
        <div className="mt-1 text-sm font-semibold text-[var(--text-primary)] font-[family-name:var(--font-family-body)] leading-snug line-clamp-2">
          {insight.title}
        </div>
      )}

      <p className="mt-1.5 text-xs text-[var(--text-primary)]/85 leading-relaxed line-clamp-3 font-[family-name:var(--font-family-body)]">
        {insight.excerpt}
      </p>

      {insight.multiFruit && (
        <div className="mt-1.5 text-[10px] text-[var(--accent-tertiary)]/90 font-[family-name:var(--font-family-caption)]">
          {insight.kind === 'answer' ? '该回答同时提到多种水果' : '该文章同时提到多种水果'}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
        <span className="truncate max-w-[70%]">
          {insight.author ? `— ${insight.author}` : '知乎用户回答'}
        </span>
        <span className="shrink-0 group-hover:text-[var(--accent-primary)] transition-colors">查看原文 ↗</span>
      </div>
    </a>
  );
}
