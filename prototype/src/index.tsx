import './core/polyfills';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './global.css';

// Chrome 61 不支持 flex gap。用布局行为检测（而非 UA）决定是否启用 margin 基线。
const supportsFlexGap = () => {
  const probe = document.createElement('div');
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.display = 'flex';
  probe.style.flexDirection = 'column';
  probe.style.setProperty('row-gap', '1px');
  probe.style.setProperty('gap', '1px');
  probe.appendChild(document.createElement('div'));
  probe.appendChild(document.createElement('div'));
  document.body.appendChild(probe);
  const supported = probe.scrollHeight === 1;
  if (probe.parentNode) probe.parentNode.removeChild(probe);
  return supported;
};

if (typeof document !== 'undefined' && !supportsFlexGap()) {
  document.documentElement.classList.add('no-flex-gap');
}

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(<App />);
}
