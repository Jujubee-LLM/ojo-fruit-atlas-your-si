declare const __AI_REPORT_ENDPOINT__: string | undefined;

const runtimeEndpoint =
  typeof window !== 'undefined'
    ? (window as unknown as { __AI_REPORT_ENDPOINT__?: string }).__AI_REPORT_ENDPOINT__ || ''
    : '';

// 构建期或运行期任一配置了端点才展示入口；纯静态部署不会出现坏按钮。
const aiWorksEndpoint =
  typeof window !== 'undefined' && /(^|\.)aiworks\.site$/.test(window.location.hostname)
    ? 'https://fruit-atlas-jujubee-llms-projects.vercel.app/api/ai-report'
    : '';

export const AI_REPORT_ENDPOINT =
  runtimeEndpoint ||
  (typeof __AI_REPORT_ENDPOINT__ !== 'undefined' && __AI_REPORT_ENDPOINT__
    ? __AI_REPORT_ENDPOINT__
    : aiWorksEndpoint);
