import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@rspack/cli';
import { rspack } from '@rspack/core';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = process.env.NODE_ENV === 'development';
const srcDir = path.resolve(__dirname, 'src');
const componentsDir = path.resolve(srcDir, 'components');
const parentDir = path.resolve(__dirname, '..');
const workspaceComponentsDir = path.resolve(parentDir, 'components');
const prototypeNodeModulesDir = path.resolve(__dirname, 'node_modules');
const prototypePnpmNodeModulesDir = path.resolve(prototypeNodeModulesDir, '.pnpm/node_modules');
const resolveModuleDirs = fs.existsSync(prototypePnpmNodeModulesDir)
  ? [prototypeNodeModulesDir, prototypePnpmNodeModulesDir]
  : [prototypeNodeModulesDir];
// A pnpm workspace can expose build dependencies and transitive imports at its root.
const workspaceConfigPath = path.resolve(parentDir, 'pnpm-workspace.yaml');
if (fs.existsSync(workspaceConfigPath)) {
  const workspaceConfig = fs.readFileSync(workspaceConfigPath, 'utf8').replace(/#.*$/gm, '');
  const packages = workspaceConfig.match(/^packages:[ \t]*([\s\S]*?)(?=^[^\s-]|(?![\s\S]))/m)?.[1].trim() ?? '';
  const entries = packages.startsWith('[') && packages.endsWith(']')
    ? packages.slice(1, -1).split(',')
    : Array.from(packages.matchAll(/^[ \t]*-[ \t]+(.+)$/gm), match => match[1]);
  const patterns = entries.map(entry => entry.trim().replace(/^['"]|['"]$/g, ''));
  const matchesPrototype = (pattern: string) =>
    path.matchesGlob(path.basename(__dirname), pattern.replace(/^\.\//, '').replace(/\/$/, ''));
  const workspaceIncludesPrototype = patterns.some(pattern => !pattern.startsWith('!') && matchesPrototype(pattern))
    && !patterns.some(pattern => pattern.startsWith('!') && matchesPrototype(pattern.slice(1)));
  if (workspaceIncludesPrototype) {
    const workspaceNodeModules = path.resolve(parentDir, 'node_modules');
    resolveModuleDirs.push(workspaceNodeModules);
    const workspacePnpmNodeModules = path.resolve(workspaceNodeModules, '.pnpm/node_modules');
    if (fs.existsSync(workspacePnpmNodeModules)) {
      resolveModuleDirs.push(workspacePnpmNodeModules);
    }
  }
}
const foreignParentFrameworkPackages = new Set([
  'vue',
  'nuxt',
  'nuxt3',
  'svelte',
  '@sveltejs/kit',
  '@angular/core',
  'solid-js',
  'astro',
  'element-plus',
  'ant-design-vue',
  'naive-ui',
  'vuetify',
  'pinia',
  'vuex',
  'vue-router',
  '@vitejs/plugin-vue',
  '@vitejs/plugin-vue-jsx',
]);
const isExternalParentRepo = (() => {
  const foreignMarkers = [
    'src/App.vue',
    'nuxt.config.ts',
    'nuxt.config.js',
    'nuxt.config.mjs',
    'svelte.config.js',
    'svelte.config.ts',
    'angular.json',
  ];
  if (foreignMarkers.some((rel) => fs.existsSync(path.resolve(parentDir, rel)))) {
    return true;
  }
  const parentPackageJsonPath = path.resolve(parentDir, 'package.json');
  if (!fs.existsSync(parentPackageJsonPath)) {
    return false;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(parentPackageJsonPath, 'utf-8')) as Record<string, unknown>;
    const depSections = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
    for (const section of depSections) {
      const deps = raw[section];
      if (deps && typeof deps === 'object' && !Array.isArray(deps)) {
        for (const pkg of Object.keys(deps as Record<string, unknown>)) {
          if (foreignParentFrameworkPackages.has(pkg)) {
            return true;
          }
        }
      }
    }
    const name = typeof raw.name === 'string' ? raw.name.trim().toLowerCase() : '';
    const isOjoWorkspacePackage = Boolean(raw.ojoWorkspace || raw.iriseWorkspace || name === 'irise-workspace');
    return !isOjoWorkspacePackage;
  } catch {
    return true;
  }
})();
const includeWorkspaceComponents = !isExternalParentRepo;
const tsconfigPath = path.resolve(__dirname, 'tsconfig.json');
const packageJsonPath = path.resolve(__dirname, 'package.json');
const postcssConfigPath = path.resolve(__dirname, 'postcss.config.js');
const tailwindConfigPath = path.resolve(__dirname, 'tailwind.config.ts');
const supabaseRuntimeConfigPath = path.resolve(__dirname, 'supabase.config.json');
const isSharedBundleBuild = process.env.IRISE_BUILD_SHARED === '1';
const isFastBundleBuild = isSharedBundleBuild;
const buildOutputPath = process.env.IRISE_BUILD_OUTPUT_DIR
  ? path.resolve(__dirname, process.env.IRISE_BUILD_OUTPUT_DIR)
  : path.resolve(__dirname, isSharedBundleBuild ? '.irise/shared-build' : 'dist');
const buildOutputCacheKey = path.relative(__dirname, buildOutputPath).replace(/\\/g, '/');
const sourceDataDir = path.resolve(__dirname, 'src/data');
const themeArtifactPath = path.resolve(__dirname, 'delivery/artifacts/theme.json');
const reactPackageRoot = path.dirname(require.resolve('react/package.json'));
const reactDomPackageRoot = path.dirname(require.resolve('react-dom/package.json'));
const reactDomClientEntry = require.resolve('react-dom/client');

const readRequiredJson = (filePath: string) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Required JSON file not found: ${filePath}`);
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (error) {
    throw new Error(`Failed to parse JSON file: ${filePath}\n${String(error)}`);
  }
};

const resolvePrototypeVersion = () => {
  const packageJson = readRequiredJson(packageJsonPath) as { version?: unknown };
  const version = typeof packageJson.version === 'string' ? packageJson.version.trim() : '';
  if (!version) {
    throw new Error(
      `Invalid package.json: "version" is required and must be a non-empty string. File: ${packageJsonPath}`
    );
  }
  return version;
};

const prototypeVersion = resolvePrototypeVersion();
const buildCacheMode = isSharedBundleBuild ? 'shared' : 'full';
const buildCacheScope = 'spa';
const buildCacheOutputScope = buildOutputCacheKey || 'dist';
const buildCacheName = ['prototype', buildCacheMode, buildCacheScope].join('-');
const buildCacheVersion = [
  prototypeVersion,
  buildCacheMode,
  buildCacheScope,
  buildCacheOutputScope,
].join('|');
const rspackCacheBuildDependencies = [
  __filename,
  packageJsonPath,
  tsconfigPath,
  postcssConfigPath,
  tailwindConfigPath,
  supabaseRuntimeConfigPath,
].filter((filePath) => fs.existsSync(filePath));

const storeDataPath = path.resolve(sourceDataDir, 'store.json');
const initialStoreData = isSharedBundleBuild
  ? (fs.existsSync(storeDataPath) ? readRequiredJson(storeDataPath) : {})
  : readRequiredJson(storeDataPath);
const initialThemeData = readRequiredJson(themeArtifactPath);
const supabaseRuntimeConfig = fs.existsSync(supabaseRuntimeConfigPath)
  ? readRequiredJson(supabaseRuntimeConfigPath)
  : {};
const appRuntimeConfig = {
  supabaseUrl: typeof supabaseRuntimeConfig.supabaseUrl === 'string' ? supabaseRuntimeConfig.supabaseUrl : '',
  supabaseAnonKey: typeof supabaseRuntimeConfig.supabaseAnonKey === 'string' ? supabaseRuntimeConfig.supabaseAnonKey : '',
};

const tempEntriesDir = path.resolve(__dirname, '.temp-entries');
if (!fs.existsSync(tempEntriesDir)) {
  fs.mkdirSync(tempEntriesDir, { recursive: true });
}

const writeFileIfChanged = (filePath: string, content: string) => {
  try {
    if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf-8') === content) {
      return;
    }
  } catch {
    // Fall through and rewrite; rspack will surface permission/path errors.
  }
  fs.writeFileSync(filePath, content, 'utf-8');
};

const buildSharedKitEntry = () => {
  const sharedKitEntryPath = path.resolve(componentsDir, 'index.ts');
  if (!fs.existsSync(sharedKitEntryPath)) {
    throw new Error(
      `Shared kit entry not found: ${sharedKitEntryPath}. ` +
        'Write the shared component kit (including src/components/index.ts) before invoking IRISE_BUILD_SHARED.'
    );
  }
  const wrapperPath = path.resolve(tempEntriesDir, 'shared.ts');
  const relativeImportPath = path
    .relative(tempEntriesDir, sharedKitEntryPath)
    .replace(/\\/g, '/');
  const normalizedImportPath = relativeImportPath.startsWith('.')
    ? relativeImportPath.replace(/\.tsx?$/, '')
    : `./${relativeImportPath.replace(/\.tsx?$/, '')}`;
  const wrapperContent = `// Auto-generated wrapper entry for the shared component kit smoke build.
// rspack pulls the shared barrel through the page-worker loader chain so that
// downstream implement_page_code imports of "@/components" cannot fail at bundle
// time. The produced bundle is throwaway.
import * as SharedKit from '${normalizedImportPath}';
import '../src/global.css';

const __sharedKitExportNames = Object.keys(SharedKit);
if (__sharedKitExportNames.length === 0) {
  throw new Error('Shared kit barrel exported nothing; check src/components/index.ts.');
}

(globalThis as Record<string, unknown>).__SHARED_KIT_EXPORTS__ = __sharedKitExportNames;
`;
  writeFileIfChanged(wrapperPath, wrapperContent);
  return { shared: wrapperPath };
};

// ── Page-level entries (OJO page-scoped build) ──
const pagesDir = path.resolve(__dirname, 'src/pages');
const pageEntries: Record<string, string> = {};
if (fs.existsSync(pagesDir)) {
  for (const dir of fs.readdirSync(pagesDir)) {
    const entryFile = path.resolve(pagesDir, dir, 'entry.page.tsx');
    if (fs.existsSync(entryFile)) {
      pageEntries[dir] = entryFile;
    }
  }
}
if (!isSharedBundleBuild && Object.keys(pageEntries).length === 0) {
  throw new Error(`No page entries found under: ${pagesDir}`);
}
const entry = isSharedBundleBuild ? buildSharedKitEntry() : pageEntries;

const spaHtmlPlugin = isSharedBundleBuild
  ? []
  : Object.keys(pageEntries).map(
      (page) =>
        new rspack.HtmlRspackPlugin({
          template: path.resolve(__dirname, 'index.html'),
          filename: `${page}.html`,
          chunks: [page],
          inject: 'body',
          minify: !isDev,
        })
    );

class InlineAssetsPlugin {
  // @ts-ignore - Compiler type compatibility issue in rspack definitions.
  apply(compiler: rspack.Compiler) {
    if (isDev) return;
    if (isSharedBundleBuild) return;

    compiler.hooks.afterEmit.tapAsync('InlineAssetsPlugin', (compilation, callback) => {
      const outputPath =
        compilation.options.output?.path || path.resolve(__dirname, 'dist');

      setTimeout(async () => {
        try {
          if (!fs.existsSync(outputPath)) {
            callback();
            return;
          }

          const htmlFiles = fs.readdirSync(outputPath).filter((f) => f.endsWith('.html'));
          let storeData = null;
          let themeData = null;

          try {
            const storePath = path.resolve(sourceDataDir, 'store.json');
            if (fs.existsSync(storePath)) {
              storeData = JSON.parse(fs.readFileSync(storePath, 'utf-8'));
            }
            if (fs.existsSync(themeArtifactPath)) {
              themeData = JSON.parse(fs.readFileSync(themeArtifactPath, 'utf-8'));
            }
          } catch (error) {
            console.warn('Failed to load data files:', error);
          }

          htmlFiles.forEach((htmlFile) => {
            const htmlPath = path.resolve(outputPath, htmlFile);
            let html = fs.readFileSync(htmlPath, 'utf-8');

            // 小工具容器禁止内联脚本，也不允许注入内联数据脚本；脚本保持外置 <script src>。
            html = html.replace(
              /<link[^>]*href="([^"]+\.css)"[^>]*>/gi,
              (match, href) => {
                if (href.startsWith('http://') || href.startsWith('https://')) return match;
                const cssPath = path.resolve(outputPath, href.replace(/^\//, ''));
                if (!fs.existsSync(cssPath)) return match;
                return `<style>${fs.readFileSync(cssPath, 'utf-8')}</style>`;
              }
            );

            fs.writeFileSync(htmlPath, html, 'utf-8');
          });

          fs.readdirSync(outputPath).forEach((file) => {
            if (
              file.endsWith('.js.map') ||
              file.endsWith('.css') ||
              file.endsWith('.css.map')
            ) {
              fs.unlinkSync(path.resolve(outputPath, file));
            }
          });

          const copyJsonDir = (fromDir: string, toDir: string) => {
            if (!fs.existsSync(fromDir)) return;
            if (!fs.existsSync(toDir)) {
              fs.mkdirSync(toDir, { recursive: true });
            }
            fs.readdirSync(fromDir).forEach((file) => {
              if (file.endsWith('.json')) {
                const sourcePath = path.resolve(fromDir, file);
                const targetPath = path.resolve(toDir, file);
                fs.copyFileSync(sourcePath, targetPath);
              }
            });
          };

          const copyJsonFile = (fromFile: string, toFile: string) => {
            if (!fs.existsSync(fromFile)) return;
            const toDir = path.dirname(toFile);
            if (!fs.existsSync(toDir)) {
              fs.mkdirSync(toDir, { recursive: true });
            }
            fs.copyFileSync(fromFile, toFile);
          };

          const generateBlueprint = (
            sourceDataDir: string,
            sourceSnapshotsDir: string,
            outputDataDir: string
          ) => {
            const appPath = path.resolve(sourceDataDir, 'app.json');
            if (!fs.existsSync(appPath)) {
              console.warn(`Blueprint skipped: app.json not found at ${appPath}`);
              return;
            }

            let entryPage: string | null = null;
            try {
              const appData = JSON.parse(fs.readFileSync(appPath, 'utf-8')) as {
                entryPage?: unknown;
              };
              if (typeof appData.entryPage === 'string' && appData.entryPage.trim()) {
                entryPage = appData.entryPage;
              } else {
                console.warn('Blueprint skipped: app.json entryPage is missing or invalid');
                return;
              }
            } catch (error) {
              console.warn('Blueprint skipped: failed to parse app.json', error);
              return;
            }

            const snapshots: Array<Record<string, unknown>> = [];
            if (fs.existsSync(sourceSnapshotsDir)) {
              const snapshotFiles = fs
                .readdirSync(sourceSnapshotsDir)
                .filter((file) => file.endsWith('.snapshots.json'))
                .sort();

              snapshotFiles.forEach((file) => {
                const snapshotPath = path.resolve(sourceSnapshotsDir, file);
                try {
                  const snapshotContent = JSON.parse(
                    fs.readFileSync(snapshotPath, 'utf-8')
                  ) as Record<string, unknown>;
                  snapshots.push(snapshotContent);
                } catch (error) {
                  console.warn(`Blueprint skipped snapshot file: ${file}`, error);
                }
              });
            }

            if (!fs.existsSync(outputDataDir)) {
              fs.mkdirSync(outputDataDir, { recursive: true });
            }

            const blueprint = {
              version: prototypeVersion,
              entryPage,
              snapshots,
            };
            fs.writeFileSync(
              path.resolve(outputDataDir, 'blueprint.json'),
              JSON.stringify(blueprint, null, 2),
              'utf-8'
            );
          };

          const sourceSnapshotsDir = path.resolve(__dirname, 'src/snapshots');
          const outputDataDir = path.resolve(outputPath, 'data');

          copyJsonDir(sourceDataDir, outputDataDir);
          copyJsonFile(themeArtifactPath, path.resolve(outputDataDir, 'theme.json'));
          copyJsonDir(sourceSnapshotsDir, path.resolve(outputPath, 'snapshots'));
          generateBlueprint(sourceDataDir, sourceSnapshotsDir, outputDataDir);
        } catch (error) {
          console.error('InlineAssetsPlugin error:', error);
        }
        callback();
      }, 100);
    });
  }
}

export default defineConfig({
  name: buildCacheName,
  bail: true,
  // 小工具容器基线为 Android 8.1 出场 WebView / Chrome 61，产物目标 ES2017。
  target: ['web', 'es2017'],
  stats: {
    preset: 'errors-warnings',
    errorDetails: true,
    moduleTrace: true,
  },
  entry,
  output: {
    path: buildOutputPath,
    filename: isDev || isFastBundleBuild ? '[name].js' : '[name].[contenthash].js',
    clean: true,
  },
  resolve: {
    modules: resolveModuleDirs,
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
    alias: {
      '@': path.resolve(__dirname, 'src'),
      ...(includeWorkspaceComponents ? { '@components': workspaceComponentsDir } : {}),
      'react$': reactPackageRoot,
      'react-dom$': reactDomPackageRoot,
      'react-dom/client$': reactDomClientEntry,
      'zustand$': path.resolve(__dirname, 'src/core/zustand-wrapper.ts'),
    },
  },
  resolveLoader: {
    modules: resolveModuleDirs,
  },
  module: {
    ...(!isDev && {
      parser: {
        javascript: {
          dynamicImportMode: 'eager',
        },
      },
    }),
    rules: [
      {
        test: /\.[jt]sx?$/,
        include: includeWorkspaceComponents ? [srcDir, workspaceComponentsDir] : [srcDir],
        exclude: /node_modules/,
        enforce: 'pre',
        use: [
          {
            loader: path.resolve(__dirname, 'tools/loaders/safe-area-env-rewrite-loader.cjs'),
          },
        ],
      },
      {
        test: /\.[jt]sx?$/,
        exclude: /node_modules/,
        use: [
          {
            loader: 'builtin:swc-loader',
            options: {
              jsc: {
                target: 'es2017',
                parser: {
                  syntax: 'typescript',
                  tsx: true,
                  decorators: false,
                },
                transform: {
                  react: {
                    runtime: 'automatic',
                    development: true,
                    refresh: false,
                  },
                },
              },
            },
          },
          {
            loader: path.resolve(__dirname, 'tools/loaders/jsx-unicode-compat-loader.cjs'),
          },
        ],
        type: 'javascript/auto',
      },
      {
        // 依赖可能携带 ES2018+ 语法（可选链 / 空值合并等），需一并转译到 Chrome 61 / ES2017，
        // 否则最终 bundle 在 Chrome 61 解析阶段直接失败。
        test: /\.(?:cjs|mjs|js)$/,
        include: /node_modules/,
        use: [
          {
            loader: 'builtin:swc-loader',
            options: {
              jsc: {
                target: 'es2017',
                parser: {
                  syntax: 'ecmascript',
                  jsx: false,
                },
              },
            },
          },
        ],
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader', 'postcss-loader'],
      },
      {
        test: /\.json$/,
        type: 'json',
      },
      {
        test: /\.(png|jpe?g|gif|svg|webp)$/i,
        type: 'asset',
      },
    ],
  },
  plugins: [
    ...spaHtmlPlugin,
    new InlineAssetsPlugin(),
    ...(!isDev && !isSharedBundleBuild
      ? [new rspack.optimize.LimitChunkCountPlugin({ maxChunks: 1 })]
      : []),
    new rspack.NormalModuleReplacementPlugin(
      /^react\/jsx-dev-runtime$/,
      path.resolve(__dirname, 'src/core/jsx-dev-runtime.js')
    ),
    new rspack.NormalModuleReplacementPlugin(
      /^react\/jsx-runtime$/,
      path.resolve(__dirname, 'src/core/jsx-dev-runtime.js')
    ),
    new rspack.DefinePlugin({
      __APP_INITIAL_STORE__: JSON.stringify(initialStoreData),
      __APP_INITIAL_THEME__: JSON.stringify(initialThemeData),
      __APP_CONFIG__: JSON.stringify(appRuntimeConfig),
      __AI_REPORT_ENDPOINT__: JSON.stringify(process.env.AI_REPORT_ENDPOINT || ''),
      __INLINE_DATA_AVAILABLE__: JSON.stringify(
        !isDev && fs.existsSync(path.resolve(__dirname, 'src/data/store.json'))
      ),
    }),
  ],
  devServer: {
    port: 3000,
    hot: false,
    open: true,
    historyApiFallback: true,
  },
  optimization: {
    minimize: !isDev && !isFastBundleBuild,
    splitChunks: isDev ? undefined : false,
  },
  // Rspack 2.0 moved persistent cache from experiments.cache to top-level
  // cache. The 1.7.x version had the hot-start path commented out upstream,
  // so cache writes never sped up subsequent builds; 2.0 ships a stable
  // implementation with `incremental` to actually skip work on cache hit.
  cache: {
    type: 'persistent',
    buildDependencies: rspackCacheBuildDependencies,
    version: buildCacheVersion,
    storage: {
      type: 'filesystem',
      directory: path.resolve(__dirname, '.rspack-cache', buildCacheName),
    },
  },
  incremental: true,
});
