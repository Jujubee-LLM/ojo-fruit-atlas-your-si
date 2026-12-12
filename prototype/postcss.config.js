import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const SAFE_AREA_TOP_RE = /env\(\s*safe-area-inset-top\s*(?:,[^)]+)?\)/g;
const SAFE_AREA_BOTTOM_RE = /env\(\s*safe-area-inset-bottom\s*(?:,[^)]+)?\)/g;
const SAFE_AREA_LEFT_RE = /env\(\s*safe-area-inset-left\s*(?:,[^)]+)?\)/g;
const SAFE_AREA_RIGHT_RE = /env\(\s*safe-area-inset-right\s*(?:,[^)]+)?\)/g;

const replaceSafeAreaEnv = (value) =>
  value
    .replace(SAFE_AREA_TOP_RE, 'var(--safe-area-inset-top)')
    .replace(SAFE_AREA_BOTTOM_RE, 'var(--safe-area-inset-bottom)')
    .replace(SAFE_AREA_LEFT_RE, 'var(--safe-area-inset-left)')
    .replace(SAFE_AREA_RIGHT_RE, 'var(--safe-area-inset-right)');

const safeAreaEnvRewritePlugin = {
  postcssPlugin: 'safe-area-env-rewrite',
  Declaration(decl) {
    if (!decl.value || !decl.value.includes('safe-area-inset-')) {
      return;
    }
    if (/^--safe-area-inset-(top|bottom|left|right)$/.test(decl.prop)) {
      return;
    }
    decl.value = replaceSafeAreaEnv(decl.value);
  },
  AtRule(rule) {
    if (!rule.params || !rule.params.includes('safe-area-inset-')) {
      return;
    }
    rule.params = replaceSafeAreaEnv(rule.params);
  },
};

// Chrome 61 不支持 inset 简写，展开为 top/right/bottom/left（保留原声明给新内核）。
const splitTopLevel = (value) => {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of value) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (/\s/.test(ch) && depth === 0) {
      if (current) {
        parts.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current) parts.push(current);
  return parts;
};

const insetFallbackPlugin = {
  postcssPlugin: 'inset-fallback',
  Declaration(decl) {
    if (decl.prop !== 'inset') return;
    const parts = splitTopLevel(decl.value.trim());
    if (parts.length === 0 || parts.length > 4) return;
    const top = parts[0];
    const right = parts.length > 1 ? parts[1] : top;
    const bottom = parts.length > 2 ? parts[2] : top;
    const left = parts.length > 3 ? parts[3] : right;
    decl.cloneBefore({ prop: 'top', value: top });
    decl.cloneBefore({ prop: 'right', value: right });
    decl.cloneBefore({ prop: 'bottom', value: bottom });
    decl.cloneBefore({ prop: 'left', value: left });
  },
};

// Chrome 61 的 Grid 使用 grid-gap 系列；为 gap/row-gap/column-gap 追加旧别名。
const gridGapFallbackPlugin = {
  postcssPlugin: 'grid-gap-fallback',
  Declaration(decl) {
    if (decl.prop === 'gap') {
      decl.cloneBefore({ prop: 'grid-gap', value: decl.value });
    } else if (decl.prop === 'row-gap') {
      decl.cloneBefore({ prop: 'grid-row-gap', value: decl.value });
    } else if (decl.prop === 'column-gap') {
      decl.cloneBefore({ prop: 'grid-column-gap', value: decl.value });
    }
  },
};

export default {
  plugins: [
    tailwindcss(),
    safeAreaEnvRewritePlugin,
    insetFallbackPlugin,
    gridGapFallbackPlugin,
    autoprefixer(),
  ],
};
