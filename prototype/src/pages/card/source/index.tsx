import React, { useState, useMemo } from 'react';
import { Download, Share2, RotateCcw, Leaf, Sparkles, Compass, Award, Check, AlertCircle, Copy, X, ExternalLink } from 'lucide-react';
import { useSessionStore, UserPersonalResult } from '@/stores/sessionStore';
import { fruitsData, fruitMap, PERSONALITY_DISCLAIMER_ZH, PERSONALITY_DISCLAIMER_EN, Fruit } from '@/stores/fruitsData';
import { BotanicalFruitFrame } from '@/components';
import { ZhihuInsightCard } from '@/components/ZhihuInsightCard';
import { AiReportSection } from '@/components/AiReportSection';
import { getInsightsForFruits, getFruitCommunityNote, getFruitZhihuPortrait, getZhihuPortraitLabel, getZhihuSearchUrl } from '@/stores/zhihuInsights';
import { shareResult, exportImage } from '@/core/minitool';

export default function CardPage() {
  const { winningFruit, getUserPersonalResult, startOver, setStep } = useSessionStore();

  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState<{ kind: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [manualShareText, setManualShareText] = useState<string | null>(null);
  const [exportPreview, setExportPreview] = useState<{ dataUrl: string; filename: string; blob: Blob; file: File } | null>(null);
  const [previewNotice, setPreviewNotice] = useState('');
  const isAiWorksHost =
    typeof window !== 'undefined' && /(^|\.)aiworks\.site$/.test(window.location.hostname);
  const isEmbedded = (() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();
  const aiWorksProjectUrl = 'https://www.zhihu.com/project/detail/241026';
  const aiWorksStandaloneUrl = 'https://qcznmiau4jnz.aiworks.site';
  const [previewCopied, setPreviewCopied] = useState(false);

  // Retrieve user personal result or build fallback
  const result: UserPersonalResult = useMemo(() => {
    const liveResult = getUserPersonalResult();
    if (liveResult && liveResult.champion) {
      return liveResult;
    }

    // Graceful fallback if opened directly without prior session
    const fallbackChampion: Fruit = (winningFruit && fruitMap[winningFruit]) || fruitsData[0];
    const fallbackRunnerUp: Fruit = fruitsData.find(f => f.id !== fallbackChampion.id) || fruitsData[1];

    return {
      champion: fallbackChampion,
      stats: {
        id: fallbackChampion.id,
        rating: 1200,
        uncertainty: 200,
        wins: 14,
        losses: 2,
        ties: 0,
        neitherCount: 0,
        comparisons: 16,
        skippedCount: 0,
        discoverySource: 'Initial Selection',
      },
      runnerUp: {
        fruit: fallbackRunnerUp,
        stats: {
          id: fallbackRunnerUp.id,
          rating: 1140,
          uncertainty: 210,
          wins: 11,
          losses: 5,
          ties: 0,
          neitherCount: 0,
          comparisons: 16,
          skippedCount: 0,
          discoverySource: 'Similarity Discovery',
        },
      },
      unexpectedDiscovery: false,
      discoverySource: 'Initial Selection',
      matchRationaleZh: `从最初的四颗种子到历经16轮甄别，你对${fallbackChampion.nameZh || fallbackChampion.name}的偏好始终如一。面对${fallbackRunnerUp.nameZh || fallbackRunnerUp.name}等诸多对手的竞争，你依然坚定青睐${fallbackChampion.flavorTags.join('与')}的层次感与${fallbackChampion.textureTags.join('与')}的质感反馈。`,
      matchRationaleEn: `From your initial seed selections through 16 pairwise comparisons, your affinity for ${fallbackChampion.name} remained unwavering, cementing its place as your definitive botanical counterpart.`,
      preferenceSignalsZh: [
        `风味指向: 核心青睐 ${fallbackChampion.flavorTags.join('与')} 维度，表现出极高一致性`,
        `质感共鸣: 偏好 ${fallbackChampion.textureTags.join('与')} 触感体验，追求丰富层次`,
        `笃定印记: 坚守本心味觉直觉，在多轮对比中毫不动摇`,
      ],
      preferenceSignalsEn: [
        `Flavor Anchor: Decisive preference for ${fallbackChampion.flavorTags.join(' & ')} notes`,
        `Texture Harmony: Drawn to ${fallbackChampion.textureTags.join(' & ')} palate balance`,
        `Loyalty Vector: Steadfast commitment to original taste instincts`,
      ],
      totalValidComparisons: 16,
      disclaimerZh: PERSONALITY_DISCLAIMER_ZH,
      disclaimerEn: PERSONALITY_DISCLAIMER_EN,
    };
  }, [getUserPersonalResult, winningFruit]);

  const fruit = result.champion;
  const zhihuNotes = getInsightsForFruits([fruit.id], 2);
  const communityNote = getFruitCommunityNote(fruit.id);
  const zhihuPortrait = getFruitZhihuPortrait(fruit.id);
  const zhihuSearchUrl = getZhihuSearchUrl(`${fruit.nameZh || fruit.name} 性格`);
  const aiReportPayload = useMemo(() => {
    const session = useSessionStore.getState();
    return {
      championId: fruit.id,
      runnerUpId: result.runnerUp?.fruit.id || null,
      selectedFruits: session.selectedFruits,
      comparisons: session.comparisons.map((c) => ({
        round: c.round,
        pair: c.pair,
        choice: c.choice,
      })),
    };
  }, [fruit.id, result.runnerUp]);

  const handleExport = () => {
    setStatus(null);
    setExporting(true);
    setTimeout(async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1000;
        canvas.height = 1460;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setStatus({
            kind: 'error',
            message: 'Export failed: canvas is not supported in this browser. • 导出失败：当前浏览器不支持画布',
          });
          setExporting(false);
          return;
        }

        // Theme colors
        const bgColor = '#FDFAF5'; // var(--background-surface)
        const borderColor = '#8B7355'; // var(--border-color)
        const textPrimary = '#2C1810'; // var(--text-primary)
        const accentPrimary = '#2D5016'; // var(--accent-primary)
        const accentSecondary = '#4A7C2F'; // var(--accent-secondary)
        const accentTertiary = '#6B1E2E'; // var(--accent-tertiary)

        // Background
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Double antique brass borders
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 4;
        ctx.strokeRect(33, 33, canvas.width - 67, canvas.height - 67);

        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 2;
        ctx.strokeRect(46, 46, canvas.width - 92, canvas.height - 92);
        ctx.setLineDash([]);

        // Corner circles / decorative accents
        const drawCornerFiligree = (x: number, y: number) => {
          ctx.save();
          ctx.fillStyle = borderColor;
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = borderColor;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        drawCornerFiligree(63, 63);
        drawCornerFiligree(canvas.width - 63, 63);
        drawCornerFiligree(63, canvas.height - 63);
        drawCornerFiligree(canvas.width - 63, canvas.height - 63);

        // Monograph Header
        ctx.textAlign = 'center';
        ctx.fillStyle = accentSecondary;
        ctx.font = '500 20px "Playfair Display", Georgia, serif';
        ctx.letterSpacing = '0.2em';
        ctx.fillText('FRUIT ATLAS  •  BOTANICAL MONOGRAPH', canvas.width / 2, 88);

        // Header hairline
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(150, 104);
        ctx.lineTo(canvas.width - 150, 104);
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Botanical Illustration Frame
        const frameY = 204;
        ctx.save();
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(canvas.width / 2, frameY, 83, 0, Math.PI * 2);
        ctx.fillStyle = '#F7F0E6';
        ctx.fill();
        ctx.stroke();

        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(canvas.width / 2, frameY, 73, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Emoji
        ctx.font = '100px serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(fruit.emoji, canvas.width / 2, frameY);

        // Fruit bilingual name
        ctx.textBaseline = 'alphabetic';
        ctx.font = 'bold 47px "Playfair Display", Georgia, serif';
        ctx.fillStyle = accentPrimary;
        ctx.fillText(`${fruit.name}  ${fruit.nameZh}`, canvas.width / 2, 338);

        // Personality Title (Chinese)
        ctx.font = '600 32px "Playfair Display", "PingFang SC", "Songti SC", serif';
        ctx.fillStyle = accentTertiary;
        ctx.fillText(`【 ${fruit.personalityTitleZh} 】`, canvas.width / 2, 388);

        // Personality Title (English)
        ctx.font = 'italic 22px "Playfair Display", Georgia, serif';
        ctx.fillStyle = accentSecondary;
        ctx.fillText(fruit.personalityTitleEn, canvas.width / 2, 425);

        // Chinese Literary Personality Description
        ctx.font = '22px "EB Garamond", "PingFang SC", "Songti SC", serif';
        ctx.fillStyle = textPrimary;
        const descZh = fruit.personalityDescriptionZh;
        const maxWidth = 700;
        let line = '';
        let curY = 480;
        for (let i = 0; i < descZh.length; i++) {
          const testLine = line + descZh[i];
          const testWidth = ctx.measureText(testLine).width;
          if (testWidth > maxWidth && i > 0) {
            ctx.fillText(line, canvas.width / 2, curY);
            line = descZh[i];
            curY += 33;
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line, canvas.width / 2, curY);

        // Keyword chips
        curY += 46;
        const keywords = fruit.personalityKeywordsZh.join('   ✦   ');
        ctx.font = '600 20px "EB Garamond", "PingFang SC", serif';
        ctx.fillStyle = accentSecondary;
        ctx.fillText(`✦   ${keywords}   ✦`, canvas.width / 2, curY);

        // English Tagline
        curY += 42;
        ctx.font = 'italic 20px "Playfair Display", Georgia, serif';
        ctx.fillStyle = accentTertiary;
        ctx.fillText(`“${fruit.personalityTaglineEn}”`, canvas.width / 2, curY);

        // Central Botanical Hairline Divider
        curY += 33;
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(100, curY);
        ctx.lineTo(canvas.width - 100, curY);
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Divider emblem
        ctx.fillStyle = bgColor;
        ctx.fillRect(canvas.width / 2 - 42, curY - 13, 83, 25);
        ctx.fillStyle = borderColor;
        ctx.font = '17px serif';
        ctx.fillText('❦ ❧', canvas.width / 2, curY + 5);

        // LAYER B: User's Personal Result Section
        curY += 46;
        ctx.font = 'bold 20px "Playfair Display", "PingFang SC", serif';
        ctx.fillStyle = accentPrimary;
        ctx.fillText('—  YOUR PERSONAL BOTANICAL MATCH • 味觉鉴定报告  —', canvas.width / 2, curY);

        // Badges: Discovery status + Runner up
        curY += 38;
        const badgeText = result.unexpectedDiscovery
          ? `✦ 意外本命探索: 跨越初始四种果实，在 ${result.discoverySource} 中脱颖而出`
          : `✦ 坚定本命之选: 历经 ${result.totalValidComparisons} 轮严苛对决，始终不负初心`;
        ctx.font = '600 17px "EB Garamond", "PingFang SC", serif';
        ctx.fillStyle = result.unexpectedDiscovery ? accentTertiary : accentPrimary;
        ctx.fillText(badgeText, canvas.width / 2, curY);

        if (result.runnerUp) {
          curY += 29;
          ctx.font = 'italic 17px "EB Garamond", "PingFang SC", serif';
          ctx.fillStyle = accentSecondary;
          ctx.fillText(`亚军果实: ${result.runnerUp.fruit.emoji} ${result.runnerUp.fruit.name} (${result.runnerUp.fruit.nameZh})`, canvas.width / 2, curY);
        }

        // Dynamic Match Rationale (Chinese)
        curY += 38;
        ctx.font = '19px "EB Garamond", "PingFang SC", "Songti SC", serif';
        ctx.fillStyle = textPrimary;
        const rationale = result.matchRationaleZh;
        let rLine = '';
        for (let i = 0; i < rationale.length; i++) {
          const testLine = rLine + rationale[i];
          const testWidth = ctx.measureText(testLine).width;
          if (testWidth > maxWidth && i > 0) {
            ctx.fillText(rLine, canvas.width / 2, curY);
            rLine = rationale[i];
            curY += 30;
          } else {
            rLine = testLine;
          }
        }
        ctx.fillText(rLine, canvas.width / 2, curY);

        // Signals list
        curY += 33;
        ctx.font = '17px "EB Garamond", "PingFang SC", serif';
        ctx.fillStyle = accentSecondary;
        result.preferenceSignalsZh.slice(0, 3).forEach((sig) => {
          ctx.fillText(`• ${sig}`, canvas.width / 2, curY);
          curY += 25;
        });

        // Site Link Footer
        ctx.font = '15px "EB Garamond", "PingFang SC", serif';
        ctx.fillStyle = accentSecondary;
        ctx.fillText('FRUIT ATLAS · 寻找你的本命水果', canvas.width / 2, canvas.height - 108);

        // Disclaimer Footnote
        ctx.font = '13px "EB Garamond", "PingFang SC", serif';
        ctx.fillStyle = '#8B7355';
        ctx.globalAlpha = 0.85;
        ctx.fillText(PERSONALITY_DISCLAIMER_ZH, canvas.width / 2, canvas.height - 79);
        ctx.font = 'italic 12px "EB Garamond", Georgia, serif';
        ctx.fillText(PERSONALITY_DISCLAIMER_EN, canvas.width / 2, canvas.height - 58);
        ctx.globalAlpha = 1.0;

        // 小工具：保存到相册；AI Works/iframe：系统保存/分享或应用内预览；普通网页：浏览器下载。
        const dataUrl = canvas.toDataURL('image/png');
        const filename = `fruit-atlas-${fruit.name.toLowerCase().replace(/\s+/g, '-')}-card.png`;
        const outcome = await exportImage(dataUrl, filename);
        if (outcome === 'album') {
          setStatus({ kind: 'success', message: 'Saved to album. • 海报已保存到相册' });
        } else if (outcome === 'downloaded') {
          setStatus({ kind: 'success', message: 'Monograph PNG downloaded. • 海报已下载' });
        } else if (outcome === 'shared') {
          setStatus({ kind: 'success', message: 'Save/share panel opened. • 已打开保存/分享面板' });
        } else {
          const blob = await (await fetch(dataUrl)).blob();
          const file = new File([blob], filename, { type: 'image/png' });
          setExportPreview({ dataUrl, filename, blob, file });
          setPreviewCopied(false);
          setPreviewNotice(
            isEmbedded
              ? '当前在知乎项目页内，浏览器限制了复制/系统分享；请长按或右键保存，或到独立页使用复制/分享。'
              : '长按图片保存，或右键选择“图片另存为”。'
          );
          setStatus({ kind: 'info', message: '已打开图片预览：长按图片保存，或右键选择“图片另存为”。' });
        }
      } catch (err) {
        console.error('Failed to export canvas:', err);
        setStatus({ kind: 'error', message: 'Export failed. Please try again. • 导出失败，请重试' });
      } finally {
        setExporting(false);
      }
    }, 100);
  };

  const handleShare = async () => {
    setStatus(null);
    setManualShareText(null);

    // PART 1: personal result
    const part1 = `【我的本命水果 · ${fruit.name} ${fruit.nameZh}】\n${fruit.personalityTitleZh} · ${fruit.personalityTitleEn}\n“${fruit.personalityTaglineEn}”\n${result.matchRationaleZh}`;

    // PART 2: invitation
    const shareUrl = isAiWorksHost
      ? aiWorksProjectUrl
      : typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';
    const part2 = `— — —\n想知道你的本命水果是哪一颗吗？\n来「果相图鉴」寻找你的本命水果${shareUrl ? `\n${shareUrl}` : ''}`;

    const shareText = `${part1}\n\n${part2}`;

    const outcome = await shareResult({
      title: `我的本命水果是 ${fruit.name}（${fruit.nameZh}）· 果相图鉴`,
      text: shareText,
      url: shareUrl || undefined,
    });
    if (outcome === 'shared') {
      setStatus({ kind: 'success', message: 'Share panel opened. • 已拉起分享面板' });
      return;
    }
    if (outcome === 'copied') {
      setStatus({ kind: 'success', message: 'Copied to clipboard! • 已复制到剪贴板' });
      return;
    }

    // 降级：展示可选中文本，由用户长按/选择手动复制。
    setManualShareText(shareText);
    setStatus({
      kind: 'info',
      message: '当前环境不支持一键分享，请长按选择并复制下方文本。',
    });
  };

  const copyPreviewImage = async () => {
    if (!exportPreview) return;
    setPreviewNotice('');
    try {
      const ClipboardItemCtor = (window as any).ClipboardItem;
      if (!navigator.clipboard?.write || !ClipboardItemCtor) throw new Error('unsupported');
      // Blob 已在打开预览时准备好；这里立即调用，避免 await 丢失用户手势。
      const item = new ClipboardItemCtor({ 'image/png': exportPreview.blob });
      await navigator.clipboard.write([item]);
      setPreviewCopied(true);
      setTimeout(() => setPreviewCopied(false), 1800);
      setPreviewNotice('图片已复制，可直接粘贴。');
      setStatus({ kind: 'success', message: 'Image copied. • 图片已复制，可直接粘贴。' });
    } catch {
      try {
        const image = document.getElementById('export-preview-image') as HTMLImageElement | null;
        if (image) {
          const range = document.createRange();
          range.selectNode(image);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          const copied = document.execCommand('copy');
          selection?.removeAllRanges();
          if (copied) {
            setPreviewNotice('已尝试复制图片；如未生效，请长按/右键保存。');
            return;
          }
        }
      } catch {
        // fall through
      }
      setPreviewNotice('当前环境不支持复制图片，请长按图片或右键“图片另存为”。');
    }
  };

  const sharePreviewImage = async () => {
    if (!exportPreview) return;
    setPreviewNotice('');
    try {
      const nav = navigator as any;
      if (
        typeof nav.share !== 'function' ||
        typeof nav.canShare !== 'function' ||
        !nav.canShare({ files: [exportPreview.file] })
      ) {
        throw new Error('unsupported');
      }
      // 不再在点击后 fetch；File 已准备好，保留用户手势。
      await nav.share({ files: [exportPreview.file], title: '果相图鉴' });
      setPreviewNotice('已打开系统分享。');
    } catch {
      setPreviewNotice('当前环境不支持系统分享，请长按图片或右键“图片另存为”。');
    }
  };

  const handleStartOver = () => {
    startOver();
    setStep('landing');
  };

  return (
    <div
      className="min-h-screen bg-[var(--background-app)] flex flex-col items-center selection:bg-[var(--accent-secondary)]/20"
      style={{
        paddingTop: 'calc(var(--spacing-loose) + var(--safe-area-inset-top))',
        paddingBottom: 'calc(var(--spacing-section) + var(--safe-area-inset-bottom))',
        paddingLeft: 'calc(var(--spacing-snug) + var(--safe-area-inset-left))',
        paddingRight: 'calc(var(--spacing-snug) + var(--safe-area-inset-right))',
      }}
    >
      <div className="max-w-2xl w-full flex flex-col items-center gap-[var(--spacing-base)]">
        
        {/* Page Heading */}
        <header className="text-center space-y-[var(--spacing-tight)]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-color)]/50 bg-[var(--background-surface)] text-[var(--accent-secondary)] text-[length:var(--font-size-caption)] font-[family-name:var(--font-family-caption)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--border-color)]" />
            <span>FRUIT ATLAS • FOLIO EDITION</span>
          </div>
          <h2 className="font-[family-name:var(--font-family-h2)] text-[length:var(--font-size-h2)] font-[number:var(--font-weight-h2)] leading-[var(--line-height-h2)] text-[var(--text-primary)]">
            Fruit Personality Card
          </h2>
          <p className="font-[family-name:var(--font-family-body-lg)] text-[length:var(--font-size-body-lg)] font-[number:var(--font-weight-body-lg)] leading-[var(--line-height-body-lg)] text-[var(--accent-secondary)]">
            寻找你的本命水果 · 专属植物档案与味觉鉴定报告
          </p>
        </header>

        {/* Botanical Monograph Card */}
        <article
          id="fruit-personality-card"
          className="relative w-full bg-[var(--background-surface)] p-6 sm:p-10 shadow-2xl rounded-sm flex flex-col items-center text-center overflow-hidden border border-[var(--border-color)]/40"
        >
          {/* Outer Antique Double Border */}
          <div className="absolute inset-3 border-2 border-[var(--border-color)] pointer-events-none" />
          {/* Inner Dashed Border */}
          <div className="absolute inset-5 border border-dashed border-[var(--border-color)] opacity-60 pointer-events-none" />

          {/* Corner Flourishes */}
          <Leaf className="absolute top-6 left-6 text-[var(--border-color)] w-5 h-5 -rotate-45 opacity-75 pointer-events-none" />
          <Leaf className="absolute top-6 right-6 text-[var(--border-color)] w-5 h-5 rotate-45 opacity-75 pointer-events-none" />
          <Leaf className="absolute bottom-6 left-6 text-[var(--border-color)] w-5 h-5 -rotate-[135deg] opacity-75 pointer-events-none" />
          <Leaf className="absolute bottom-6 right-6 text-[var(--border-color)] w-5 h-5 rotate-[135deg] opacity-75 pointer-events-none" />

          {/* LAYER A: Fixed Fruit Personality Profile */}
          <section className="relative z-10 w-full flex flex-col items-center gap-[var(--spacing-base)] pt-4 pb-2">
            
            {/* Monograph Top Ribbon */}
            <div className="text-[var(--accent-secondary)] tracking-widest text-[0.75rem] uppercase font-[family-name:var(--font-family-caption)] border-b border-[var(--border-color)]/30 pb-1 px-4">
              Botanical Monograph No. {fruit.id.toUpperCase()}
            </div>

            {/* Botanical Frame & Emoji */}
            <div className="my-1">
              <BotanicalFruitFrame
                emoji={fruit.emoji}
                size="xl"
                shape="oval"
                className="shadow-md"
                ariaLabel={fruit.name}
              />
            </div>

            {/* Names & Titles */}
            <div className="flex flex-col items-center gap-1">
              <h1 className="font-[family-name:var(--font-family-display)] text-3xl sm:text-4xl font-[number:var(--font-weight-display)] text-[var(--accent-primary)] tracking-[var(--letter-spacing-display)]">
                {fruit.name} <span className="font-serif text-2xl sm:text-3xl font-medium text-[var(--text-primary)]">({fruit.nameZh})</span>
              </h1>
              
              <div className="mt-1 flex flex-col items-center">
                <span className="font-serif text-xl sm:text-2xl font-semibold text-[var(--accent-tertiary)] tracking-wide">
                  【 {fruit.personalityTitleZh} 】
                </span>
                <span className="font-[family-name:var(--font-family-body)] italic text-sm sm:text-base text-[var(--accent-secondary)] mt-0.5">
                  {fruit.personalityTitleEn}
                </span>
              </div>

              <span className="font-[family-name:var(--font-family-caption)] italic text-xs text-[var(--border-color)] mt-1 uppercase tracking-wider">
                — {fruit.category} Family • {fruit.season} Season —
              </span>
            </div>

            {/* Chinese Literary Description (40-70 chars) */}
            <div className="max-w-lg px-2 sm:px-6">
              <p className="font-[family-name:var(--font-family-body-lg)] text-base sm:text-lg leading-relaxed text-[var(--text-primary)] text-justify sm:text-center">
                {fruit.personalityDescriptionZh}
              </p>
            </div>

            {/* 3 Chinese Personality Keyword Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {fruit.personalityKeywordsZh.map((kw, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 font-serif text-xs sm:text-sm font-medium text-[var(--accent-primary)] bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/30 rounded-full px-3.5 py-1"
                >
                  <Sparkles className="w-3 h-3 text-[var(--accent-secondary)]" />
                  {kw}
                </span>
              ))}
            </div>

            {/* English Tagline */}
            <p className="font-[family-name:var(--font-family-body)] italic text-sm sm:text-base text-[var(--accent-tertiary)] max-w-md px-4">
              “{fruit.personalityTaglineEn}”
            </p>
          </section>

          {/* Ornamental Botanical Hairline Divider */}
          <div className="relative w-full my-4 flex items-center justify-center">
            <div className="w-full border-t border-[var(--border-color)]/40" />
            <div className="absolute bg-[var(--background-surface)] px-3 text-[var(--border-color)] text-sm flex items-center gap-1.5 font-serif select-none">
              <Leaf className="w-3.5 h-3.5 rotate-45" />
              <span>❦</span>
              <Leaf className="w-3.5 h-3.5 -rotate-45" />
            </div>
          </div>

          {/* LAYER B: User's Personal Result (Dynamic Match Interpretation) */}
          <section className="relative z-10 w-full flex flex-col items-center gap-4 py-2 px-1 sm:px-4">
            
            <div className="flex flex-col items-center gap-1">
              <span className="font-[family-name:var(--font-family-caption)] uppercase tracking-widest text-xs font-semibold text-[var(--accent-primary)]">
                Personal Palate Record • 个人味觉印记
              </span>
              <h3 className="font-[family-name:var(--font-family-h3)] text-lg sm:text-xl font-[number:var(--font-weight-h3)] text-[var(--text-primary)]">
                Why This Fruit Is Your Soul Match
              </h3>
            </div>

            {/* Badges / Callouts */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {result.unexpectedDiscovery ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs font-medium bg-[var(--accent-tertiary)]/10 border border-[var(--accent-tertiary)]/40 text-[var(--accent-tertiary)]">
                  <Compass className="w-3.5 h-3.5" />
                  意外本命探索（{result.discoverySource}）
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs font-medium bg-[var(--accent-primary)]/10 border border-[var(--accent-primary)]/40 text-[var(--accent-primary)]">
                  <Award className="w-3.5 h-3.5" />
                  初心坚定入选
                </span>
              )}

              {result.runnerUp && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs font-medium bg-[var(--background-app)] border border-[var(--border-color)]/50 text-[var(--text-primary)]">
                  <span>决选惜败亚军:</span>
                  <span className="font-semibold text-[var(--accent-secondary)]">
                    {result.runnerUp.fruit.emoji} {result.runnerUp.fruit.nameZh || result.runnerUp.fruit.name}
                  </span>
                </span>
              )}

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs text-[var(--accent-secondary)] bg-[var(--background-app)] border border-[var(--border-color)]/30">
                {result.totalValidComparisons} 轮对决甄选
              </span>
            </div>

            {/* Dynamic Match Rationale Text */}
            <div className="w-full bg-[var(--background-app)]/60 border border-[var(--border-color)]/30 rounded-sm p-4 sm:p-5 text-left">
              <p className="font-[family-name:var(--font-family-body)] text-sm sm:text-base leading-relaxed text-[var(--text-primary)] mb-3">
                {result.matchRationaleZh}
              </p>
              <p className="font-[family-name:var(--font-family-body)] italic text-xs sm:text-sm leading-relaxed text-[var(--accent-secondary)] border-t border-[var(--border-color)]/20 pt-2.5">
                {result.matchRationaleEn}
              </p>
            </div>

            {/* Preference Signals Breakdown */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {result.preferenceSignalsZh.slice(0, 3).map((sig, idx) => {
                const [label, desc] = sig.includes(':') ? sig.split(':') : [sig, ''];
                return (
                  <div
                    key={idx}
                    className="flex flex-col text-left p-3 rounded-sm border border-[var(--border-color)]/30 bg-[var(--background-surface)] shadow-xs"
                  >
                    <span className="font-serif text-xs font-bold text-[var(--accent-primary)] mb-1">
                      {label}
                    </span>
                    <span className="text-xs text-[var(--text-primary)] leading-normal">
                      {desc || sig}
                    </span>
                  </div>
                );
              })}
            </div>

            {communityNote && (
              <p className="w-full text-left text-xs text-[var(--accent-secondary)]/90 font-[family-name:var(--font-family-body)] italic mb-2">
                口味印象：{communityNote}
              </p>
            )}

            {zhihuPortrait && (
              <p className="w-full text-left text-xs text-[var(--accent-primary)]/90 font-[family-name:var(--font-family-body)] leading-relaxed">
                <span className="font-semibold">{getZhihuPortraitLabel(zhihuPortrait.basis)}</span>
                {zhihuPortrait.text}
              </p>
            )}

            {/* Zhihu community notes */}
            <div className="w-full text-left">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs uppercase tracking-[0.15em] text-[var(--text-secondary)] font-[family-name:var(--font-family-caption)]">
                  知乎er怎么说 · {fruit.nameZh || fruit.name}
                </span>
                <span className="text-[10px] text-[var(--border-color)] font-[family-name:var(--font-family-caption)]">
                  来自知乎真实回答
                </span>
              </div>
              {zhihuNotes.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {zhihuNotes.map((insight) => (
                    <ZhihuInsightCard key={insight.url} insight={insight} />
                  ))}
                </div>
              ) : (
                <div className="border border-dashed border-[var(--border-color)]/50 rounded-sm p-4 text-center">
                  <p className="text-xs text-[var(--text-secondary)] font-[family-name:var(--font-family-body)]">
                    暂无该水果相关的知乎引用
                  </p>
                  <a
                    href={zhihuSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-xs text-[var(--accent-primary)] underline underline-offset-2 hover:text-[var(--accent-secondary)] font-[family-name:var(--font-family-body)]"
                  >
                    在知乎搜索「{fruit.nameZh || fruit.name}」相关讨论 ↗
                  </a>
                </div>
              )}
            </div>

            <AiReportSection payload={aiReportPayload} />

          </section>

          {/* Footnote / Disclaimer */}
          <footer className="relative z-10 w-full mt-6 pt-4 border-t border-[var(--border-color)]/30 flex flex-col items-center gap-1 text-[var(--border-color)]">
            <div className="flex items-center gap-1 text-xs">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <p className="font-[family-name:var(--font-family-caption)] text-[11px] sm:text-xs leading-normal">
                {result.disclaimerZh}
              </p>
            </div>
            <p className="font-[family-name:var(--font-family-caption)] italic text-[10px] sm:text-[11px] opacity-75 leading-normal">
              {result.disclaimerEn}
            </p>
          </footer>

        </article>

        {/* Action Controls */}
        <div className="flex flex-col w-full gap-[var(--spacing-snug)] pt-2">
          {/* Inline Status Message */}
          {status && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center gap-2 p-3 rounded-sm border text-xs sm:text-sm font-[family-name:var(--font-family-caption)] ${
                status.kind === 'success'
                  ? 'bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]/30 text-[var(--accent-primary)]'
                  : status.kind === 'error'
                  ? 'bg-[var(--accent-tertiary)]/10 border-[var(--accent-tertiary)]/30 text-[var(--accent-tertiary)]'
                  : 'bg-[var(--background-surface)] border-[var(--border-color)]/50 text-[var(--text-primary)]'
              }`}
            >
              {status.kind === 'success' ? (
                <Check className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
              ) : status.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 text-[var(--accent-tertiary)]" />
              ) : (
                <Sparkles className="w-4 h-4 shrink-0 text-[var(--border-color)]" />
              )}
              <span className="leading-relaxed">{status.message}</span>
            </div>
          )}

          {/* Primary Action: Export as Image */}
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full flex items-center justify-center gap-2.5 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/90 active:scale-[0.99] text-[var(--text-inverse)] py-3.5 px-6 rounded-sm font-[family-name:var(--font-family-button)] text-[length:var(--font-size-button)] font-[number:var(--font-weight-button)] tracking-[var(--letter-spacing-button)] transition-all disabled:opacity-70 shadow-sm cursor-pointer"
          >
            <Download className="w-5 h-5" />
            <span>{exporting ? 'Generating Monograph PNG...' : 'Export as Image • 导出精美海报'}</span>
          </button>

          {/* Secondary Actions: Share & Start Over */}
          <div className="flex flex-col sm:flex-row gap-[var(--spacing-snug)] w-full">
            <button
              onClick={handleShare}
              className="flex-1 flex items-center justify-center gap-2 border-2 border-[var(--accent-primary)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/5 active:bg-[var(--accent-primary)]/10 py-3 px-5 rounded-sm font-[family-name:var(--font-family-button)] text-[length:var(--font-size-button)] font-[number:var(--font-weight-button)] tracking-[var(--letter-spacing-button)] transition-colors cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
              <span>Share Result • 分享结果</span>
            </button>

            <button
              onClick={handleStartOver}
              className="flex-1 flex items-center justify-center gap-2 border-2 border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--border-color)]/10 active:bg-[var(--border-color)]/20 py-3 px-5 rounded-sm font-[family-name:var(--font-family-button)] text-[length:var(--font-size-button)] font-[number:var(--font-weight-button)] tracking-[var(--letter-spacing-button)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Start Over • 重新探索</span>
            </button>
          </div>

          {/* Manual Share Textarea Fallback */}
          {manualShareText && (
            <div className="w-full flex flex-col gap-1.5 p-3 rounded-sm border border-[var(--border-color)]/50 bg-[var(--background-surface)]">
              <label className="text-xs font-serif font-medium text-[var(--accent-primary)]">
                可复制分享文本：
              </label>
              <textarea
                readOnly
                value={manualShareText}
                rows={4}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full text-xs sm:text-sm font-[family-name:var(--font-family-body)] p-2.5 rounded-sm border border-[var(--border-color)]/40 bg-[var(--background-app)] text-[var(--text-primary)] resize-none focus:outline-none focus:border-[var(--accent-primary)]"
              />
              <span className="text-[11px] text-[var(--accent-secondary)] italic font-[family-name:var(--font-family-caption)]">
                提示：长按上方文本选择并复制。
              </span>
            </div>
          )}
        </div>

        {exportPreview && (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="保存结果图片"
          >
            <div className="w-full max-w-sm flex flex-col items-center gap-3">
              <img
                id="export-preview-image"
                src={exportPreview.dataUrl}
                alt="果相图鉴结果海报"
                className="max-h-[68vh] w-auto rounded-sm shadow-2xl bg-white"
                draggable
              />
              <p className="text-center text-xs leading-relaxed text-white/90 font-[family-name:var(--font-family-body)]">
                长按图片保存到相册；桌面端右键选择“图片另存为”。
              </p>
              {previewNotice && (
                <p className="text-center text-[11px] leading-relaxed text-white/70 font-[family-name:var(--font-family-caption)]">
                  {previewNotice}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!isEmbedded && (
                  <>
                    <button
                      type="button"
                      onClick={copyPreviewImage}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white text-black text-xs font-[family-name:var(--font-family-button)]"
                    >
                      {previewCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {previewCopied ? '已复制' : '复制图片'}
                    </button>
                    <button
                      type="button"
                      onClick={sharePreviewImage}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/50 text-white text-xs font-[family-name:var(--font-family-button)]"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      系统分享
                    </button>
                  </>
                )}
                {isEmbedded && (
                  <a
                    href={aiWorksStandaloneUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white text-black text-xs font-[family-name:var(--font-family-button)]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    在独立页复制/分享
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setExportPreview(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/30 text-white/80 text-xs font-[family-name:var(--font-family-button)]"
                >
                  <X className="w-3.5 h-3.5" />
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
