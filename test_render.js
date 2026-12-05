/* Unit tests for Markdown table, code block copy, and offline LaTeX math rendering. */
'use strict';

const assert = require('assert');
const { renderMarkdown, codeStore } = require('./src/webview.js');

const sample = [
  '## 渲染测试',
  '',
  '| 算法 | 关键公式 | 特点 |',
  '| :--- | :---: | ---: |',
  '| PPO | $L(\\theta) = \\min(r_t A_t, \\text{clip}(r_t) A_t)$ | 稳定 |',
  '| GRPO | $\\hat{A}_i = \\frac{r_i - \\mu}{\\sigma}$ | 无 Critic |',
  '',
  '独立公式块：',
  '',
  '$$\\mathbb{E}_{x \\sim \\mathcal{D}}\\left[\\frac{1}{N} \\sum_{i=1}^{N} \\sqrt{x_i^2 + \\epsilon}\\right]$$',
  '',
  '行内代码中的 `$HOME` 不应被当成公式。',
  '',
  '```python',
  'def clip_ratio(r, eps=0.2):',
  '    return max(1 - eps, min(1 + eps, r))',
  '```',
].join('\n');

const html = renderMarkdown(sample);

// 1. Table rendering check
assert(html.includes('<table class="ds-table">'), 'Expected GFM table');
assert(html.includes('<th style="text-align:center">关键公式</th>'), 'Expected centered header');
assert(html.includes('<td style="text-align:right">无 Critic</td>'), 'Expected right-aligned cell');

// 2. LaTeX math rendering check
assert(html.includes('<div class="ds-math-block">'), 'Expected display math block');
assert(html.includes('ds-math-frac'), 'Expected rendered fraction');
assert(html.includes('ds-math-sqrt'), 'Expected rendered sqrt');
assert(html.includes('𝔼'), 'Expected blackboard bold E');
assert(html.includes('∑'), 'Expected summation symbol');
assert(html.includes('<code>$HOME</code>'), 'Expected literal $HOME inside backticks');

// 3. Code block copy button check
assert(html.includes('class="ds-copy-btn" data-code-id="0"'), 'Expected copy button with code id 0');
assert(html.includes('<span class="ds-code-lang">python</span>'), 'Expected language label');
assert.strictEqual(
  codeStore[0],
  'def clip_ratio(r, eps=0.2):\n    return max(1 - eps, min(1 + eps, r))',
  'Expected exact unescaped code in codeStore'
);

console.log('ALL RENDER TESTS PASSED (Tables + Code Copy + Offline LaTeX Math)!');
