// Chrome 61 (Android 8.1 出厂 WebView) 缺少的少量运行时 API 兜底。
// 只补齐当前业务/依赖实际会用到的能力，不引入通用 polyfill 包。
export {};

if (typeof window !== 'undefined' && typeof window.queueMicrotask !== 'function') {
  (window as unknown as { queueMicrotask: (callback: () => void) => void }).queueMicrotask = (
    callback: () => void
  ) => {
    Promise.resolve().then(callback);
  };
}

if (typeof Promise !== 'undefined' && typeof Promise.prototype.finally !== 'function') {
  (Promise.prototype as unknown as { finally: unknown }).finally = function finallyPolyfill(
    this: Promise<unknown>,
    callback?: (() => void) | null
  ): Promise<unknown> {
    const PromiseCtor = (this.constructor as PromiseConstructor) || Promise;
    return this.then(
      (value) => PromiseCtor.resolve(callback ? callback() : undefined).then(() => value),
      (reason) =>
        PromiseCtor.resolve(callback ? callback() : undefined).then(() => {
          throw reason;
        })
    );
  };
}

// 普通网页 / AI Works 环境恢复外部字体；小工具容器内不加载外链字体。
if (typeof document !== 'undefined' && typeof window !== 'undefined' && !(window as any).xhs) {
  const fontHref =
    'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap';
  if (!document.querySelector('link[data-fruit-atlas-web-fonts]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontHref;
    link.setAttribute('data-fruit-atlas-web-fonts', '');
    document.head.appendChild(link);
  }
}

if (typeof Array.prototype.flatMap !== 'function') {
  (Array.prototype as unknown as { flatMap: unknown }).flatMap = function flatMap<T, U>(
    this: T[],
    callback: (value: T, index: number, array: T[]) => U | U[],
    thisArg?: unknown
  ): U[] {
    const output: U[] = [];
    this.forEach((value, index) => {
      const mapped = callback.call(thisArg, value, index, this);
      if (Array.isArray(mapped)) {
        output.push(...(mapped as U[]));
      } else {
        output.push(mapped as U);
      }
    });
    return output;
  };
}
