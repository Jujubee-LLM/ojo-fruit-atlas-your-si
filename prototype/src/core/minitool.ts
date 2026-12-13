// 小红书小工具平台能力适配层。
// 有 window.xhs（小工具容器）时只使用平台能力，不回退浏览器存储；
// 没有 window.xhs（普通网页 / AI Works）时回退浏览器能力，保证网页体验完整。

type MiniToolStorageResult = { data?: string | null; errMsg?: string };
type MiniToolResult = { errMsg?: string };

interface MiniToolApi {
  setStorage?: (options: { key: string; data: string; encrypt?: boolean }) => Promise<MiniToolResult>;
  getStorage?: (options: { key: string; encrypt?: boolean }) => Promise<MiniToolStorageResult>;
  removeStorage?: (options: { key: string }) => Promise<MiniToolResult>;
  saveImageToPhotosAlbum?: (options: { filePath: string }) => Promise<MiniToolResult>;
  share?: (options: { type: 'card' | 'image'; image_resource?: string }) => Promise<unknown>;
}

interface XhsRuntime {
  miniTool?: MiniToolApi;
  buildVersion?: string | number;
  miniToolEnv?: { buildVersion?: string | number };
}

declare global {
  interface Window {
    xhs?: XhsRuntime;
  }
}

const STORAGE_MIN_CLIENT_VERSION = 9460;
const SHARE_MIN_CLIENT_VERSION = 9530;

const memoryStore = new Map<string, string>();

export const getMiniTool = (): MiniToolApi | null => {
  if (typeof window === 'undefined') return null;
  const miniTool = window.xhs && window.xhs.miniTool;
  return miniTool && typeof miniTool === 'object' ? miniTool : null;
};

export const isMiniToolRuntime = (): boolean => Boolean(getMiniTool());

const readBuildVersion = (): number | null => {
  if (typeof window === 'undefined' || !window.xhs) return null;
  const raw = window.xhs.buildVersion ?? window.xhs.miniToolEnv?.buildVersion;
  if (raw === undefined || raw === null || raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

const isClientVersionAtLeast = (minVersion: number): boolean => {
  const version = readBuildVersion();
  if (version === null) return true;
  return version >= minVersion;
};

const getWebStorage = (): Storage | null => {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage || null;
  } catch {
    return null;
  }
};

export const setLocalData = async (key: string, data: unknown): Promise<boolean> => {
  let serialized: string;
  try {
    serialized = JSON.stringify(data);
  } catch {
    return false;
  }
  if (typeof serialized !== 'string') return false;

  memoryStore.set(key, serialized);

  const miniTool = getMiniTool();
  if (miniTool) {
    if (
      typeof miniTool.setStorage !== 'function' ||
      !isClientVersionAtLeast(STORAGE_MIN_CLIENT_VERSION)
    ) {
      return false;
    }
    try {
      const result = await miniTool.setStorage({ key, data: serialized });
      return Boolean(result) && result.errMsg === 'setStorage:ok';
    } catch {
      return false;
    }
  }

  const webStorage = getWebStorage();
  if (webStorage) {
    try {
      webStorage.setItem(key, serialized);
      return true;
    } catch {
      return false;
    }
  }
  return false;
};

export const getLocalData = async (key: string): Promise<{ ok: boolean; value?: unknown }> => {
  const miniTool = getMiniTool();
  if (miniTool) {
    if (
      typeof miniTool.getStorage === 'function' &&
      isClientVersionAtLeast(STORAGE_MIN_CLIENT_VERSION)
    ) {
      try {
        const result = await miniTool.getStorage({ key });
        if (result && typeof result.data === 'string') {
          try {
            return { ok: true, value: JSON.parse(result.data) };
          } catch {
            return { ok: false };
          }
        }
        if (result && result.data == null) return { ok: false };
      } catch {
        // 平台读取失败时退回内存缓存（仅本次会话）。
      }
    }
    const cached = memoryStore.get(key);
    if (typeof cached === 'string') {
      try {
        return { ok: true, value: JSON.parse(cached) };
      } catch {
        return { ok: false };
      }
    }
    return { ok: false };
  }

  const webStorage = getWebStorage();
  if (webStorage) {
    try {
      const raw = webStorage.getItem(key);
      if (raw) return { ok: true, value: JSON.parse(raw) };
    } catch {
      // ignore
    }
  }
  const cached = memoryStore.get(key);
  if (typeof cached === 'string') {
    try {
      return { ok: true, value: JSON.parse(cached) };
    } catch {
      return { ok: false };
    }
  }
  return { ok: false };
};

export const removeLocalData = async (key: string): Promise<boolean> => {
  memoryStore.delete(key);
  const miniTool = getMiniTool();
  if (miniTool) {
    if (
      typeof miniTool.removeStorage !== 'function' ||
      !isClientVersionAtLeast(STORAGE_MIN_CLIENT_VERSION)
    ) {
      return false;
    }
    try {
      const result = await miniTool.removeStorage({ key });
      return Boolean(result) && result.errMsg === 'removeStorage:ok';
    } catch {
      return false;
    }
  }

  const webStorage = getWebStorage();
  if (webStorage) {
    try {
      webStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }
  return false;
};

export const canPlatformShare = (): boolean => {
  const miniTool = getMiniTool();
  return Boolean(
    miniTool && typeof miniTool.share === 'function' && isClientVersionAtLeast(SHARE_MIN_CLIENT_VERSION)
  );
};

export type ShareOutcome = 'shared' | 'copied' | 'manual';

// 小工具：分享小工具卡片；网页：优先系统分享，其次剪贴板，最后手动复制。
export const shareResult = async (payload: { title: string; text: string; url?: string }): Promise<ShareOutcome> => {
  const miniTool = getMiniTool();
  if (miniTool) {
    if (typeof miniTool.share === 'function' && isClientVersionAtLeast(SHARE_MIN_CLIENT_VERSION)) {
      try {
        await miniTool.share({ type: 'card' });
        return 'shared';
      } catch {
        return 'manual';
      }
    }
    return 'manual';
  }

  const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
  if (nav && typeof nav.share === 'function') {
    try {
      await nav.share(payload);
      return 'shared';
    } catch {
      // 用户取消分享，继续尝试剪贴板。
    }
  }
  if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(payload.text);
      return 'copied';
    } catch {
      // ignore
    }
  }
  return 'manual';
};

export const canSaveImageToAlbum = (): boolean => {
  const miniTool = getMiniTool();
  return Boolean(miniTool && typeof miniTool.saveImageToPhotosAlbum === 'function');
};

export type ExportOutcome = 'album' | 'downloaded' | 'shared' | 'manual';

const isEmbedded = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

const isAiWorksHost = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /(^|\.)aiworks\.site$/.test(window.location.hostname);
};

const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return new File([blob], filename, { type: blob.type || 'image/png' });
};

// 小工具：保存到相册；AI Works/iframe：优先系统保存/分享，失败则返回 manual 由页面展示可长按保存的预览；普通网页：浏览器下载。
export const exportImage = async (dataUrl: string, filename: string): Promise<ExportOutcome> => {
  const miniTool = getMiniTool();
  if (miniTool) {
    if (typeof miniTool.saveImageToPhotosAlbum === 'function') {
      try {
        const result = await miniTool.saveImageToPhotosAlbum({ filePath: dataUrl });
        if (result && (result.errMsg === undefined || result.errMsg === 'saveImageToPhotosAlbum:ok')) {
          return 'album';
        }
        return 'manual';
      } catch {
        return 'manual';
      }
    }
    return 'manual';
  }

  const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
  const embedded = isEmbedded() || isAiWorksHost();

  if (embedded) {
    try {
      const file = await dataUrlToFile(dataUrl, filename);
      if (nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: '果相图鉴' });
        return 'shared';
      }
    } catch {
      // 用户取消或环境不支持，继续尝试原生保存。
    }

    try {
      const picker = (window as any).showSaveFilePicker;
      if (typeof picker === 'function') {
        const handle = await picker({
          suggestedName: filename,
          types: [{ description: 'PNG 图片', accept: { 'image/png': ['.png'] } }],
        });
        const writable = await handle.createWritable();
        const blob = await (await fetch(dataUrl)).blob();
        await writable.write(blob);
        await writable.close();
        return 'downloaded';
      }
    } catch {
      // File System Access API 在 iframe 中可能被限制，交给页面预览兜底。
    }
  }

  if (!embedded) {
    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return 'downloaded';
    } catch {
      // fall through
    }
  }

  return 'manual';
};

// 兼容旧调用
export const shareCard = async (): Promise<boolean> => {
  const outcome = await shareResult({ title: '果相图鉴', text: '来果相图鉴测出你的本命水果' });
  return outcome === 'shared';
};

export const saveImageToAlbum = async (dataUrl: string): Promise<boolean> => {
  const outcome = await exportImage(dataUrl, 'fruit-atlas-card.png');
  return outcome === 'album' || outcome === 'downloaded';
};
