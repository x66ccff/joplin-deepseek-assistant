/* DeepSeek Assistant WebView UI (Mist Glass dsh-Go style, tables, code copy, offline LaTeX math) */
(function (globalScope) {
  'use strict';

  const $ = (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);

  let isSending = false;
  let timerHandle = null;
  let timerStart = 0;
  let activeStreamEl = null;
  let activeStreamHasContent = false;
  let typewriterHandle = null;
  let currentSettings = {
    model: 'deepseek-flash',
    webSearch: false,
    reasoningEffort: 'medium',
    themeMode: 'auto',
  };
  const EFFORT_LABELS = {
    none: '关',
    low: '低',
    medium: '中',
    high: '高',
    max: '极限',
  };
  const codeStore = [];
  const replyStore = [];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* =========================================================================
   * Theme Auto-Detection (Mist Light vs Deep Slate Dark)
   * ========================================================================= */
  function detectJoplinIsDark() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    try {
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--joplin-background-color').trim();
      const hex = bg.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (hex) {
        let h = hex[1];
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        const r = parseInt(h.slice(0, 2), 16);
        const g = parseInt(h.slice(2, 4), 16);
        const b = parseInt(h.slice(4, 6), 16);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        return lum < 128;
      }
    } catch (_) {}
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function applyTheme(mode) {
    const root = $('ds-root');
    if (!root) return;
    const isDark = mode === 'dark' || (mode === 'auto' && detectJoplinIsDark());
    root.classList.toggle('ds-theme-dark', isDark);
    root.classList.toggle('ds-theme-light', !isDark);
  }

  /* =========================================================================
   * Lightweight Offline LaTeX-to-HTML Math Renderer (Zero external CDN)
   * ========================================================================= */
  const LATEX_SYMBOLS = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε',
    zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
    lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ',
    tau: 'τ', upsilon: 'υ', phi: 'ϕ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
    Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    infty: '∞', nabla: '∇', partial: '∂', ell: 'ℓ', hbar: 'ℏ',
    sum: '<span class="ds-math-op">∑</span>',
    prod: '<span class="ds-math-op">∏</span>',
    int: '<span class="ds-math-op">∫</span>',
    iint: '<span class="ds-math-op">∬</span>',
    oint: '<span class="ds-math-op">∮</span>',
    pm: '±', mp: '∓', times: '×', cdot: '·', div: '÷', ast: '∗', star: '⋆', circ: '∘',
    le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡',
    sim: '∼', simeq: '≃', cong: '≅', propto: '∝', ll: '≪', gg: '≫',
    in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇',
    cup: '∪', cap: '∩', emptyset: '∅', varnothing: '∅',
    forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨',
    to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔',
    Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', iff: '⇔', mapsto: '↦',
    dots: '…', ldots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱',
    langle: '⟨', rangle: '⟩', lceil: '⌈', rceil: '⌉', lfloor: '⌊', rfloor: '⌋',
    quad: '&nbsp;&nbsp;', qquad: '&nbsp;&nbsp;&nbsp;&nbsp;',
    log: '<span class="ds-math-text">log</span>',
    ln: '<span class="ds-math-text">ln</span>',
    exp: '<span class="ds-math-text">exp</span>',
    sin: '<span class="ds-math-text">sin</span>',
    cos: '<span class="ds-math-text">cos</span>',
    tan: '<span class="ds-math-text">tan</span>',
    max: '<span class="ds-math-text">max</span>',
    min: '<span class="ds-math-text">min</span>',
    argmax: '<span class="ds-math-text">arg&thinsp;max</span>',
    argmin: '<span class="ds-math-text">arg&thinsp;min</span>',
    lim: '<span class="ds-math-text">lim</span>',
    sup: '<span class="ds-math-text">sup</span>',
    inf: '<span class="ds-math-text">inf</span>',
    clip: '<span class="ds-math-text">clip</span>',
  };

  const BLACKBOARD_MAP = {
    E: '𝔼', R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ', I: '𝕀',
  };

  function readGroup(src, pos) {
    while (pos < src.length && src[pos] === ' ') pos += 1;
    if (pos >= src.length) return { content: '', next: pos };
    if (src[pos] === '{') {
      let depth = 0;
      const start = pos + 1;
      for (let i = pos; i < src.length; i += 1) {
        if (src[i] === '{') depth += 1;
        else if (src[i] === '}') {
          depth -= 1;
          if (depth === 0) return { content: src.slice(start, i), next: i + 1 };
        }
      }
      return { content: src.slice(start), next: src.length };
    }
    if (src[pos] === '\\') {
      const m = src.slice(pos).match(/^\\[a-zA-Z]+|^\\./);
      if (m) return { content: m[0], next: pos + m[0].length };
    }
    return { content: src[pos], next: pos + 1 };
  }

  function renderLatexInner(tex) {
    const src = String(tex || '')
      .replace(/\\begin\{(aligned|align\*?|gather\*?|equation\*?)\}/g, '')
      .replace(/\\end\{(aligned|align\*?|gather\*?|equation\*?)\}/g, '')
      .replace(/&/g, ' ');
    let out = '';
    let i = 0;

    while (i < src.length) {
      const ch = src[i];
      if (ch === '\\') {
        if (src[i + 1] === '\\') { out += '<br/>'; i += 2; continue; }
        if (src[i + 1] === ',' || src[i + 1] === ';' || src[i + 1] === '!' || src[i + 1] === ' ') {
          out += '&thinsp;'; i += 2; continue;
        }
        if (src[i + 1] === '{' || src[i + 1] === '}' || src[i + 1] === '%' || src[i + 1] === '$' || src[i + 1] === '_') {
          out += escapeHtml(src[i + 1]); i += 2; continue;
        }
        const cmdMatch = src.slice(i + 1).match(/^[a-zA-Z]+/);
        if (cmdMatch) {
          const cmd = cmdMatch[0];
          i += 1 + cmd.length;
          if (cmd === 'left' || cmd === 'right' || cmd === 'big' || cmd === 'Big' || cmd === 'bigg' || cmd === 'Bigg') {
            if (i < src.length && src[i] === '.') i += 1;
            continue;
          }
          if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
            const g1 = readGroup(src, i);
            const g2 = readGroup(src, g1.next);
            i = g2.next;
            out += `<span class="ds-math-frac"><span class="ds-math-num">${renderLatexInner(g1.content)}</span><span class="ds-math-den">${renderLatexInner(g2.content)}</span></span>`;
            continue;
          }
          if (cmd === 'sqrt') {
            const g = readGroup(src, i);
            i = g.next;
            out += `<span class="ds-math-sqrt"><span class="ds-math-sqrt-rad">√</span><span class="ds-math-sqrt-body">${renderLatexInner(g.content)}</span></span>`;
            continue;
          }
          if (cmd === 'text' || cmd === 'textrm' || cmd === 'mathrm' || cmd === 'operatorname') {
            const g = readGroup(src, i);
            i = g.next;
            out += `<span class="ds-math-text">${escapeHtml(g.content)}</span>`;
            continue;
          }
          if (cmd === 'mathbf' || cmd === 'boldsymbol' || cmd === 'bm') {
            const g = readGroup(src, i);
            i = g.next;
            out += `<strong>${renderLatexInner(g.content)}</strong>`;
            continue;
          }
          if (cmd === 'mathbb') {
            const g = readGroup(src, i);
            i = g.next;
            const mapped = g.content.split('').map((c) => BLACKBOARD_MAP[c] || escapeHtml(c)).join('');
            out += `<span style="font-style:normal;">${mapped}</span>`;
            continue;
          }
          if (cmd === 'mathcal') {
            const g = readGroup(src, i);
            i = g.next;
            out += `<em style="font-family:cursive,serif;">${escapeHtml(g.content)}</em>`;
            continue;
          }
          if (cmd === 'hat' || cmd === 'widehat') {
            const g = readGroup(src, i);
            i = g.next;
            out += `${renderLatexInner(g.content)}&#x0302;`;
            continue;
          }
          if (cmd === 'bar' || cmd === 'overline') {
            const g = readGroup(src, i);
            i = g.next;
            out += `<span style="text-decoration:overline;">${renderLatexInner(g.content)}</span>`;
            continue;
          }
          if (cmd === 'tilde' || cmd === 'widetilde') {
            const g = readGroup(src, i);
            i = g.next;
            out += `${renderLatexInner(g.content)}&#x0303;`;
            continue;
          }
          if (cmd === 'vec') {
            const g = readGroup(src, i);
            i = g.next;
            out += `${renderLatexInner(g.content)}&#x20D7;`;
            continue;
          }
          if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
            out += LATEX_SYMBOLS[cmd];
            continue;
          }
          out += `<span class="ds-math-text">${escapeHtml(cmd)}</span>`;
          continue;
        }
        i += 1;
        continue;
      }
      if (ch === '^') { const g = readGroup(src, i + 1); i = g.next; out += `<sup>${renderLatexInner(g.content)}</sup>`; continue; }
      if (ch === '_') { const g = readGroup(src, i + 1); i = g.next; out += `<sub>${renderLatexInner(g.content)}</sub>`; continue; }
      if (ch === '{' || ch === '}') { i += 1; continue; }
      if (/[a-zA-Z]/.test(ch)) { out += `<span class="ds-math-var">${ch}</span>`; i += 1; continue; }
      if (ch === '-') { out += '−'; i += 1; continue; }
      out += escapeHtml(ch);
      i += 1;
    }
    return out;
  }

  function renderLatex(tex, isDisplay) {
    const html = renderLatexInner(String(tex || '').trim());
    return isDisplay
      ? `<div class="ds-math-block">${html}</div>`
      : `<span class="ds-math-inline">${html}</span>`;
  }

  /* =========================================================================
   * Markdown Renderer (Code blocks + Copy, GFM Tables, Math, Lists, Links)
   * ========================================================================= */
  function isTableSeparatorLine(line) {
    const trimmed = line.trim();
    if (!trimmed.includes('|')) return false;
    const cells = trimmed.replace(/^\|/, '').replace(/\|$/, '').split('|');
    if (cells.length === 0) return false;
    return cells.every((c) => /^\s*:?-{3,}:?\s*$/.test(c));
  }

  function splitTableRow(line) {
    let s = line.trim();
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|')) s = s.slice(0, -1);
    return s.split('|').map((c) => c.trim());
  }

  function parseTableAlignments(sepLine) {
    return splitTableRow(sepLine).map((cell) => {
      const left = cell.startsWith(':');
      const right = cell.endsWith(':');
      if (left && right) return 'center';
      if (right) return 'right';
      return 'left';
    });
  }

  function renderMarkdown(text) {
    const src = String(text || '');
    const tokens = [];
    function stash(html) {
      const idx = tokens.length;
      tokens.push(html);
      return `@@TOK_${idx}@@`;
    }

    let work = src.replace(/```([\w+-]*)[ \t]*\r?\n([\s\S]*?)```/g, function (_, lang, rawCode) {
      const cleanCode = rawCode.replace(/\r?\n$/, '');
      const codeId = codeStore.length;
      codeStore.push(cleanCode);
      const safeLang = escapeHtml(lang || 'text');
      const html =
        `<div class="ds-code-block">` +
        `<div class="ds-code-header"><span class="ds-code-lang">${safeLang}</span>` +
        `<button type="button" class="ds-copy-btn" data-code-id="${codeId}">复制</button></div>` +
        `<pre><code>${escapeHtml(cleanCode)}</code></pre></div>`;
      return `\n${stash(html)}\n`;
    });

    work = work.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => `\n${stash(renderLatex(tex, true))}\n`);
    work = work.replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => `\n${stash(renderLatex(tex, true))}\n`);
    work = work.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code>${escapeHtml(code)}</code>`));
    work = work.replace(/\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, (_, tex) => stash(renderLatex(tex, false)));
    work = work.replace(/\\\((.+?)\\\)/g, (_, tex) => stash(renderLatex(tex, false)));

    function restoreTokens(s) {
      let prev = s;
      for (let pass = 0; pass < 3; pass += 1) {
        const next = prev.replace(/@@TOK_(\d+)@@/g, (_, n) => tokens[Number(n)] || '');
        if (next === prev) break;
        prev = next;
      }
      return prev;
    }

    function inlineFmt(rawLine) {
      let s = escapeHtml(rawLine);
      s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return restoreTokens(s);
    }

    const lines = work.split(/\r?\n/);
    const out = [];
    let inUl = false;
    let inOl = false;
    function closeLists() {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (inOl) { out.push('</ol>'); inOl = false; }
    }

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const trimmed = line.trim();

      if (/^@@TOK_\d+@@$/.test(trimmed)) {
        closeLists();
        out.push(restoreTokens(trimmed));
        continue;
      }

      if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
        closeLists();
        const headers = splitTableRow(line);
        const aligns = parseTableAlignments(lines[i + 1]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
          rows.push(splitTableRow(lines[i]));
          i += 1;
        }
        i -= 1;

        let tbl = '<div class="ds-table-wrap"><table class="ds-table"><thead><tr>';
        for (let c = 0; c < headers.length; c += 1) {
          tbl += `<th style="text-align:${aligns[c] || 'left'}">${inlineFmt(headers[c])}</th>`;
        }
        tbl += '</tr></thead><tbody>';
        for (const r of rows) {
          tbl += '<tr>';
          for (let c = 0; c < headers.length; c += 1) {
            tbl += `<td style="text-align:${aligns[c] || 'left'}">${inlineFmt(r[c] || '')}</td>`;
          }
          tbl += '</tr>';
        }
        tbl += '</tbody></table></div>';
        out.push(tbl);
        continue;
      }

      if (/^([-*_])\1{2,}$/.test(trimmed)) { closeLists(); out.push('<hr/>'); continue; }
      const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) { closeLists(); out.push(`<h${hMatch[1].length}>${inlineFmt(hMatch[2])}</h${hMatch[1].length}>`); continue; }
      const qMatch = line.match(/^>\s?(.*)$/);
      if (qMatch) { closeLists(); out.push(`<blockquote>${inlineFmt(qMatch[1])}</blockquote>`); continue; }
      const ulMatch = line.match(/^\s*[-*+]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) { out.push('</ol>'); inOl = false; }
        if (!inUl) { out.push('<ul>'); inUl = true; }
        out.push(`<li>${inlineFmt(ulMatch[1])}</li>`);
        continue;
      }
      const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) { out.push('</ul>'); inUl = false; }
        if (!inOl) { out.push('<ol>'); inOl = true; }
        out.push(`<li>${inlineFmt(olMatch[1])}</li>`);
        continue;
      }
      closeLists();
      if (trimmed === '') continue;
      out.push(`<p>${inlineFmt(line)}</p>`);
    }
    closeLists();
    return out.join('\n');
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function formatElapsed(ms) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function startDockTimer() {
    stopDockTimer();
    timerStart = Date.now();
    const el = $('ds-dock-timer');
    if (el) el.textContent = '0:00';
    timerHandle = setInterval(() => {
      const t = $('ds-dock-timer');
      if (t) t.textContent = formatElapsed(Date.now() - timerStart);
    }, 500);
  }

  function stopDockTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function syncModeIndicators() {
    const isPro = currentSettings.model === 'deepseek-v4-pro';
    const eff = currentSettings.webSearch && currentSettings.reasoningEffort === 'none'
      ? 'medium'
      : (currentSettings.reasoningEffort || 'medium');
    const effTxt = EFFORT_LABELS[eff] || '中';

    const lbl = $('ds-model-label');
    if (lbl) {
      const baseName = isPro ? 'V4 Pro' : 'Flash';
      lbl.textContent = eff === 'none' ? baseName : `${baseName} · ${effTxt}`;
    }

    const sBadge = $('ds-tray-search-state');
    if (sBadge) {
      sBadge.textContent = currentSettings.webSearch ? '开' : '关';
      sBadge.classList.toggle('on', Boolean(currentSettings.webSearch));
    }
    const tBadge = $('ds-tray-think-state');
    if (tBadge) {
      tBadge.textContent = effTxt;
      tBadge.classList.toggle('on', eff !== 'none');
    }

    const strip = $('ds-mode-strip');
    if (strip) {
      const chips = [];
      if (currentSettings.webSearch) chips.push('<span class="ds-mode-chip">🌐 联网已开启</span>');
      if (chips.length > 0 && !isSending) {
        strip.innerHTML = chips.join('');
        strip.classList.remove('hidden');
      } else {
        strip.innerHTML = '';
        strip.classList.add('hidden');
      }
    }
  }

  function updateSendButton() {
    const input = $('ds-input');
    const btn = $('ds-btn-send');
    if (!input || !btn) return;
    btn.disabled = isSending || input.value.trim().length === 0;
  }

  function setStatus(text) {
    const dock = $('ds-dock-pill');
    const span = $('ds-status-text');
    const dot = $('ds-status-dot');
    const state = $('ds-pet-state');
    if (!dock || !span) return;
    if (text) {
      span.textContent = text;
      dock.classList.remove('hidden');
      if (dot) { dot.classList.remove('ds-dot-ready'); dot.classList.add('ds-dot-working'); }
      if (state) state.textContent = text.includes('联网') ? '联网中' : '生成中';
      syncModeIndicators();
    } else {
      dock.classList.add('hidden');
      stopDockTimer();
      if (dot) { dot.classList.add('ds-dot-ready'); dot.classList.remove('ds-dot-working'); }
      if (state) state.textContent = '就绪';
      syncModeIndicators();
    }
  }

  function isNearBottom() {
    const el = $('ds-messages');
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 90;
  }

  function scrollToBottom(force) {
    const el = $('ds-messages');
    if (el && (force || isNearBottom())) el.scrollTop = el.scrollHeight;
  }

  function createStreamingBubble() {
    clearWelcome();
    const container = $('ds-messages');
    const div = document.createElement('div');
    div.className = 'ds-msg ds-msg-assistant ds-streaming';
    div.innerHTML =
      '<div class="ds-stream-tools"></div>' +
      '<details class="ds-reasoning hidden" open><summary>✦ 深度思考中…</summary><div class="ds-md ds-stream-reason"></div></details>' +
      '<div class="ds-md ds-stream-body"><span class="ds-caret"></span></div>' +
      '<div class="ds-stream-foot"></div>';
    container.appendChild(div);
    scrollToBottom(true);
    return div;
  }

  function updateStreamingChunk(kind, text) {
    if (!activeStreamEl) return;
    if (kind === 'reasoning') {
      const det = activeStreamEl.querySelector('.ds-reasoning');
      const box = activeStreamEl.querySelector('.ds-stream-reason');
      if (det && box) {
        det.classList.remove('hidden');
        box.innerHTML = renderMarkdown(text);
      }
    } else if (kind === 'content') {
      activeStreamHasContent = true;
      const body = activeStreamEl.querySelector('.ds-stream-body');
      const det = activeStreamEl.querySelector('.ds-reasoning');
      if (det && !det.classList.contains('hidden')) {
        const sum = det.querySelector('summary');
        if (sum) sum.textContent = '✦ 深度思考过程';
        det.removeAttribute('open');
      }
      if (body) {
        body.innerHTML = `${renderMarkdown(text)}<span class="ds-caret"></span>`;
      }
    }
    scrollToBottom(false);
  }

  function finalizeStreamingBubble(el, replyText, extra, animateTypewriter) {
    if (!el) return;
    el.classList.remove('ds-streaming');

    const toolsBox = el.querySelector('.ds-stream-tools');
    if (toolsBox && extra && Array.isArray(extra.toolTrace) && extra.toolTrace.length > 0) {
      const items = extra.toolTrace
        .map((t) => `<div class="ds-tool-item">${t.ok ? '✓' : '!'} ${escapeHtml(t.label)}</div>`)
        .join('');
      toolsBox.innerHTML = `<details class="ds-tools"><summary><span>🔧</span><span>已执行 ${extra.toolTrace.length} 步工具调用</span></summary>${items}</details>`;
    }

    const det = el.querySelector('.ds-reasoning');
    const rBox = el.querySelector('.ds-stream-reason');
    if (det && rBox && extra && extra.reasoning) {
      det.classList.remove('hidden');
      det.removeAttribute('open');
      const sum = det.querySelector('summary');
      if (sum) sum.textContent = '✦ 深度思考过程';
      rBox.innerHTML = renderMarkdown(extra.reasoning);
    } else if (det && (!extra || !extra.reasoning)) {
      det.classList.add('hidden');
    }

    const footBox = el.querySelector('.ds-stream-foot');
    const replyId = replyStore.length;
    replyStore.push(replyText);
    const metaParts = [];
    if (extra && extra.model) metaParts.push(extra.model === 'deepseek-v4-pro' ? 'V4 Pro' : 'Flash');
    if (extra && Array.isArray(extra.toolTrace) && extra.toolTrace.length > 0) metaParts.push(`${extra.toolTrace.length} 步`);
    if (extra && typeof extra.elapsedMs === 'number') metaParts.push(`${(extra.elapsedMs / 1000).toFixed(1)}s`);
    const footHtml =
      `<div class="ds-turn-foot">` +
      `<button type="button" class="ds-foot-btn ds-copy-reply" data-reply-id="${replyId}">复制全文</button>` +
      `<span class="ds-foot-meta">${escapeHtml(metaParts.join(' · '))}</span>` +
      `</div>`;

    const body = el.querySelector('.ds-stream-body');
    if (!animateTypewriter || !replyText || replyText.length < 4) {
      if (body) body.innerHTML = renderMarkdown(replyText);
      if (footBox) footBox.innerHTML = footHtml;
      scrollToBottom(false);
      return;
    }

    // Smooth fallback typewriter reveal when Android runtime buffers SSE until completion
    let cursor = 0;
    const total = replyText.length;
    const step = Math.max(2, Math.ceil(total / 48));
    if (typewriterHandle) clearInterval(typewriterHandle);
    typewriterHandle = setInterval(() => {
      cursor = Math.min(total, cursor + step);
      if (body) {
        const partial = replyText.slice(0, cursor);
        body.innerHTML = cursor < total
          ? `${renderMarkdown(partial)}<span class="ds-caret"></span>`
          : renderMarkdown(replyText);
      }
      scrollToBottom(false);
      if (cursor >= total) {
        clearInterval(typewriterHandle);
        typewriterHandle = null;
        if (footBox) footBox.innerHTML = footHtml;
        scrollToBottom(false);
      }
    }, 24);
  }

  function clearWelcome() {
    const w = document.querySelector('.ds-welcome');
    if (w) w.remove();
  }

  function appendMessage(role, text, extra) {
    clearWelcome();
    const container = $('ds-messages');
    const div = document.createElement('div');
    div.className = `ds-msg ds-msg-${role}`;

    if (role === 'user' || role === 'error') {
      div.textContent = text;
    } else {
      let inner = '';
      if (extra && Array.isArray(extra.toolTrace) && extra.toolTrace.length > 0) {
        const items = extra.toolTrace
          .map((t) => `<div class="ds-tool-item">${t.ok ? '✓' : '!'} ${escapeHtml(t.label)}</div>`)
          .join('');
        inner += `<details class="ds-tools"><summary><span>🔧</span><span>已执行 ${extra.toolTrace.length} 步工具调用</span></summary>${items}</details>`;
      }
      if (extra && extra.reasoning) {
        inner += `<details class="ds-reasoning"><summary>✦ 深度思考过程</summary><div class="ds-md">${renderMarkdown(extra.reasoning)}</div></details>`;
      }
      inner += `<div class="ds-md">${renderMarkdown(text)}</div>`;

      const replyId = replyStore.length;
      replyStore.push(text);
      const metaParts = [];
      if (extra && extra.model) metaParts.push(extra.model === 'deepseek-v4-pro' ? 'V4 Pro' : 'Flash');
      if (extra && Array.isArray(extra.toolTrace) && extra.toolTrace.length > 0) metaParts.push(`${extra.toolTrace.length} 步`);
      if (extra && typeof extra.elapsedMs === 'number') metaParts.push(`${(extra.elapsedMs / 1000).toFixed(1)}s`);

      inner +=
        `<div class="ds-turn-foot">` +
        `<button type="button" class="ds-foot-btn ds-copy-reply" data-reply-id="${replyId}">复制全文</button>` +
        `<span class="ds-foot-meta">${escapeHtml(metaParts.join(' · '))}</span>` +
        `</div>`;
      div.innerHTML = inner;
    }

    container.appendChild(div);
    scrollToBottom();
  }

  function updateCurrentNoteLabel(note) {
    const el = $('ds-current-note-label');
    if (!el) return;
    el.textContent = note && note.title ? note.title : 'DeepSeek 鲸鱼娘';
  }

  function toggleTray(forceClose) {
    const tray = $('ds-tray');
    const plus = $('ds-btn-plus');
    if (!tray || !plus) return;
    const willClose = forceClose === true || !tray.classList.contains('hidden');
    tray.classList.toggle('hidden', willClose);
    plus.classList.toggle('open', !willClose);
  }

  async function sendMessage(overrideText) {
    if (isSending) return;
    const input = $('ds-input');
    const text = (typeof overrideText === 'string' ? overrideText : input.value).trim();
    if (!text) return;

    toggleTray(true);
    if (typeof overrideText !== 'string') {
      input.value = '';
      input.style.height = 'auto';
    }

    isSending = true;
    updateSendButton();
    appendMessage('user', text);
    activeStreamHasContent = false;
    activeStreamEl = createStreamingBubble();
    startDockTimer();
    setStatus(currentSettings.webSearch ? '联网思考中…' : '深度思考中…');

    try {
      const resp = await webviewApi.postMessage({ type: 'chat', text });
      if (resp && resp.ok) {
        const needFallbackReveal = !activeStreamHasContent;
        finalizeStreamingBubble(activeStreamEl, resp.reply, {
          reasoning: resp.reasoning,
          toolTrace: resp.toolTrace,
          model: resp.model || currentSettings.model,
          elapsedMs: resp.elapsedMs,
        }, needFallbackReveal);
      } else {
        if (activeStreamEl) activeStreamEl.remove();
        appendMessage('error', (resp && resp.error) || '请求失败，请检查网络或 API Key。');
      }
    } catch (err) {
      if (activeStreamEl) activeStreamEl.remove();
      appendMessage('error', `通信错误: ${err && err.message ? err.message : String(err)}`);
    } finally {
      activeStreamEl = null;
      isSending = false;
      setStatus('');
      updateSendButton();
    }
  }

  function bindEvents() {
    $('ds-btn-settings').addEventListener('click', () => {
      toggleTray(true);
      $('ds-settings-drawer').classList.toggle('hidden');
      $('ds-settings-status').textContent = '';
    });

    $('ds-btn-close-settings').addEventListener('click', () => {
      $('ds-settings-drawer').classList.add('hidden');
    });

    $('ds-btn-plus').addEventListener('click', () => toggleTray());

    $('ds-tray-settings').addEventListener('click', () => {
      toggleTray(true);
      $('ds-settings-drawer').classList.remove('hidden');
    });

    $('ds-btn-save-settings').addEventListener('click', async () => {
      const payload = {
        apiKey: $('ds-input-key').value.trim(),
        model: $('ds-select-model').value,
        baseUrl: $('ds-input-baseurl').value.trim() || 'https://api.deepseek.com',
        webSearch: $('ds-chk-websearch').checked,
        reasoningEffort: $('ds-select-effort').value,
        includeCurrentNoteContext: $('ds-chk-context').checked,
        confirmDelete: $('ds-chk-confirm-del').checked,
        themeMode: $('ds-select-theme').value,
        customSystemPrompt: $('ds-input-sysprompt').value,
      };
      const resp = await webviewApi.postMessage({ type: 'saveSettings', settings: payload });
      if (resp && resp.ok) {
        currentSettings.model = resp.model || 'deepseek-flash';
        currentSettings.webSearch = Boolean(resp.webSearch);
        currentSettings.reasoningEffort = resp.reasoningEffort || 'medium';
        currentSettings.themeMode = resp.themeMode || 'auto';
        applyTheme(currentSettings.themeMode);
        syncModeIndicators();
        $('ds-input-key').value = '';
        if (resp.hasApiKey) $('ds-input-key').placeholder = '已保存 (输入新 Key 可覆盖)';
        $('ds-settings-status').textContent = '已保存 ✓';
        setTimeout(() => $('ds-settings-drawer').classList.add('hidden'), 450);
      }
    });

    $('ds-pill-model').addEventListener('click', async () => {
      const res = await webviewApi.postMessage({ type: 'quickToggle', key: 'model' });
      if (res && res.ok) {
        currentSettings.model = res.model;
        $('ds-select-model').value = res.model;
        syncModeIndicators();
      }
    });

    $('ds-pill-search').addEventListener('click', async () => {
      const res = await webviewApi.postMessage({ type: 'quickToggle', key: 'webSearch' });
      if (res && res.ok) {
        currentSettings.webSearch = Boolean(res.value);
        $('ds-chk-websearch').checked = currentSettings.webSearch;
        syncModeIndicators();
      }
    });

    $('ds-pill-think').addEventListener('click', async () => {
      const res = await webviewApi.postMessage({ type: 'quickToggle', key: 'reasoningEffort' });
      if (res && res.ok) {
        currentSettings.reasoningEffort = res.value || 'medium';
        $('ds-select-effort').value = currentSettings.reasoningEffort;
        syncModeIndicators();
      }
    });

    $('ds-btn-new').addEventListener('click', async () => {
      toggleTray(true);
      await webviewApi.postMessage({ type: 'clearChat' });
      const box = $('ds-messages');
      const mascotSrc = ($('ds-dock-mascot') && $('ds-dock-mascot').src) || '';
      box.innerHTML = `
        <div class="ds-welcome">
          ${mascotSrc ? `<img class="ds-welcome-mascot" src="${mascotSrc}" alt="Whale-Girl" />` : ''}
          <div class="ds-welcome-title">已开始新对话</div>
          <div class="ds-welcome-sub">支持笔记增删查改 · DeepSeek 官方联网搜索 · 表格与数学公式</div>
        </div>
      `;
    });

    $('ds-btn-refresh-note').addEventListener('click', async () => {
      const res = await webviewApi.postMessage({ type: 'getCurrentNote' });
      updateCurrentNoteLabel(res && res.currentNote);
    });

    $('ds-btn-send').addEventListener('click', () => sendMessage());

    const input = $('ds-input');
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = `${Math.min(input.scrollHeight, 132)}px`;
      updateSendButton();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    document.addEventListener('click', async (e) => {
      const copyBtn = e.target.closest('.ds-copy-btn');
      if (copyBtn) {
        const raw = codeStore[Number(copyBtn.getAttribute('data-code-id'))];
        if (typeof raw === 'string') {
          const ok = await copyText(raw);
          copyBtn.textContent = ok ? '已复制 ✓' : '复制失败';
          copyBtn.classList.toggle('copied', ok);
          setTimeout(() => { copyBtn.textContent = '复制'; copyBtn.classList.remove('copied'); }, 1500);
        }
        return;
      }

      const replyBtn = e.target.closest('.ds-copy-reply');
      if (replyBtn) {
        const raw = replyStore[Number(replyBtn.getAttribute('data-reply-id'))];
        if (typeof raw === 'string') {
          const ok = await copyText(raw);
          replyBtn.textContent = ok ? '已复制 ✓' : '复制失败';
          setTimeout(() => { replyBtn.textContent = '复制全文'; }, 1500);
        }
        return;
      }

      const chip = e.target.closest('.ds-chip');
      if (chip) {
        const prompt = chip.getAttribute('data-prompt');
        if (prompt) sendMessage(prompt);
      }
    });

    if (typeof webviewApi !== 'undefined' && typeof webviewApi.onMessage === 'function') {
      webviewApi.onMessage((ev) => {
        const msg = ev && ev.message ? ev.message : ev;
        if (!msg) return;
        if (msg.type === 'status') setStatus(msg.text);
        else if (msg.type === 'stream') updateStreamingChunk(msg.kind, msg.text);
        else if (msg.type === 'currentNoteChanged') updateCurrentNoteLabel(msg.currentNote);
      });
    }
  }

  async function init() {
    applyTheme('auto');
    bindEvents();
    updateSendButton();
    try {
      const data = await webviewApi.postMessage({ type: 'init' });
      if (data && data.settings) {
        const s = data.settings;
        currentSettings.model = s.model || 'deepseek-flash';
        currentSettings.webSearch = Boolean(s.webSearch);
        currentSettings.reasoningEffort = s.reasoningEffort || 'medium';
        currentSettings.themeMode = s.themeMode || 'auto';
        $('ds-select-model').value = currentSettings.model;
        $('ds-select-effort').value = currentSettings.reasoningEffort;
        $('ds-select-theme').value = currentSettings.themeMode;
        $('ds-input-baseurl').value = s.baseUrl || 'https://api.deepseek.com';
        $('ds-chk-websearch').checked = currentSettings.webSearch;
        $('ds-chk-context').checked = Boolean(s.includeCurrentNoteContext);
        $('ds-chk-confirm-del').checked = Boolean(s.confirmDelete);
        if ($('ds-input-sysprompt')) $('ds-input-sysprompt').value = s.customSystemPrompt || '';
        applyTheme(currentSettings.themeMode);
        syncModeIndicators();

        if (s.hasApiKey) {
          $('ds-input-key').placeholder = `已配置 (${s.apiKeyMasked})，留空保持不变`;
        } else {
          $('ds-settings-drawer').classList.remove('hidden');
          $('ds-settings-status').textContent = '请先填写 API Key';
        }
      }
      updateCurrentNoteLabel(data && data.currentNote);
      if (data && Array.isArray(data.history) && data.history.length > 0) {
        for (const m of data.history) {
          if (m.role === 'user' || m.role === 'assistant') appendMessage(m.role, m.content);
        }
      }
    } catch (err) {
      appendMessage('error', `初始化失败: ${err && err.message ? err.message : String(err)}`);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { renderMarkdown, renderLatex, codeStore };
  }
})(typeof window !== 'undefined' ? window : globalThis);
