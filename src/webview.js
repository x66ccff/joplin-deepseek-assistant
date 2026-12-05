/* DeepSeek Assistant WebView UI (dsh-go style, tables, code copy, offline LaTeX math) */
(function (globalScope) {
  'use strict';

  const $ = (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);

  let isSending = false;
  let currentSettings = {
    model: 'deepseek-flash',
    webSearch: false,
    thinkingMode: false,
  };
  const codeStore = [];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* =========================================================================
   * Lightweight Offline LaTeX-to-HTML Math Renderer (Zero external CDN)
   * Supports: \frac, \sqrt, ^{}, _{}, Greek letters, operators, \mathbb,
   * \mathcal, \text, \mathbf, \mathrm, \hat/\bar/\tilde/\vec, \left/\right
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
        if (src[i + 1] === '\\') {
          out += '<br/>';
          i += 2;
          continue;
        }
        if (src[i + 1] === ',' || src[i + 1] === ';' || src[i + 1] === '!' || src[i + 1] === ' ') {
          out += '&thinsp;';
          i += 2;
          continue;
        }
        if (src[i + 1] === '{' || src[i + 1] === '}' || src[i + 1] === '%' || src[i + 1] === '$' || src[i + 1] === '_') {
          out += escapeHtml(src[i + 1]);
          i += 2;
          continue;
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

      if (ch === '^') {
        const g = readGroup(src, i + 1);
        i = g.next;
        out += `<sup>${renderLatexInner(g.content)}</sup>`;
        continue;
      }

      if (ch === '_') {
        const g = readGroup(src, i + 1);
        i = g.next;
        out += `<sub>${renderLatexInner(g.content)}</sub>`;
        continue;
      }

      if (ch === '{' || ch === '}') {
        i += 1;
        continue;
      }

      if (/[a-zA-Z]/.test(ch)) {
        out += `<span class="ds-math-var">${ch}</span>`;
        i += 1;
        continue;
      }

      if (ch === '-') {
        out += '−';
        i += 1;
        continue;
      }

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

    // 1. Extract fenced code blocks FIRST (preserve raw unescaped code for copy button!)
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

    // 2. Extract display math $$...$$ (and \[...\] fallback)
    work = work.replace(/\$\$([\s\S]+?)\$\$/g, function (_, tex) {
      return `\n${stash(renderLatex(tex, true))}\n`;
    });
    work = work.replace(/\\\[([\s\S]+?)\\\]/g, function (_, tex) {
      return `\n${stash(renderLatex(tex, true))}\n`;
    });

    // 3. Extract inline code `...` BEFORE inline math so `$HOME` in backticks stays literal
    work = work.replace(/`([^`\n]+)`/g, function (_, code) {
      return stash(`<code>${escapeHtml(code)}</code>`);
    });

    // 4. Extract inline math $...$ (and \(...\) fallback)
    work = work.replace(/\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, function (_, tex) {
      return stash(renderLatex(tex, false));
    });
    work = work.replace(/\\\((.+?)\\\)/g, function (_, tex) {
      return stash(renderLatex(tex, false));
    });

    function restoreTokens(s) {
      let prev = s;
      for (let pass = 0; pass < 3; pass += 1) {
        const next = prev.replace(/@@TOK_(\d+)@@/g, function (_, n) {
          return tokens[Number(n)] || '';
        });
        if (next === prev) break;
        prev = next;
      }
      return prev;
    }

    function inlineFmt(rawLine) {
      let s = escapeHtml(rawLine);
      // Links [text](https://...)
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

      // Standalone block token (code block or display math)
      if (/^@@TOK_\d+@@$/.test(trimmed)) {
        closeLists();
        out.push(restoreTokens(trimmed));
        continue;
      }

      // GFM Table detection: current line has '|', next line is separator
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
          const al = aligns[c] || 'left';
          tbl += `<th style="text-align:${al}">${inlineFmt(headers[c])}</th>`;
        }
        tbl += '</tr></thead><tbody>';
        for (const r of rows) {
          tbl += '<tr>';
          for (let c = 0; c < headers.length; c += 1) {
            const al = aligns[c] || 'left';
            tbl += `<td style="text-align:${al}">${inlineFmt(r[c] || '')}</td>`;
          }
          tbl += '</tr>';
        }
        tbl += '</tbody></table></div>';
        out.push(tbl);
        continue;
      }

      // Horizontal rule
      if (/^([-*_])\1{2,}$/.test(trimmed)) {
        closeLists();
        out.push('<hr/>');
        continue;
      }

      // Headings
      const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        const lvl = hMatch[1].length;
        out.push(`<h${lvl}>${inlineFmt(hMatch[2])}</h${lvl}>`);
        continue;
      }

      // Blockquote
      const qMatch = line.match(/^>\s?(.*)$/);
      if (qMatch) {
        closeLists();
        out.push(`<blockquote>${inlineFmt(qMatch[1])}</blockquote>`);
        continue;
      }

      // Unordered list
      const ulMatch = line.match(/^\s*[-*+]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) { out.push('</ol>'); inOl = false; }
        if (!inUl) { out.push('<ul>'); inUl = true; }
        out.push(`<li>${inlineFmt(ulMatch[1])}</li>`);
        continue;
      }

      // Ordered list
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
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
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

  function setPetWorking(working, label) {
    const mascot = $('ds-mascot-hdr');
    const dot = $('ds-pet-state');
    if (mascot) {
      mascot.classList.toggle('ds-mascot-working', working);
      mascot.classList.toggle('ds-mascot-idle', !working);
    }
    if (dot) {
      dot.classList.toggle('working', working);
      dot.textContent = working ? (label || '干活中') : '待命';
    }
  }

  function syncQuickPills() {
    const pillModel = $('ds-pill-model');
    const pillSearch = $('ds-pill-search');
    const pillThink = $('ds-pill-think');
    if (pillModel) {
      const isPro = currentSettings.model === 'deepseek-v4-pro';
      pillModel.textContent = isPro ? '✨ V4 Pro' : '⚡ Flash';
      pillModel.classList.toggle('active', isPro);
    }
    if (pillSearch) {
      pillSearch.classList.toggle('active', Boolean(currentSettings.webSearch));
    }
    if (pillThink) {
      const effectiveThink = Boolean(currentSettings.thinkingMode || currentSettings.webSearch);
      pillThink.classList.toggle('active', effectiveThink);
    }
  }

  function scrollToBottom() {
    const el = $('ds-messages');
    if (el) el.scrollTop = el.scrollHeight;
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
          .map((t) => `<div class="ds-tool-item">${t.ok ? '✅' : '⚠️'} ${escapeHtml(t.label)}</div>`)
          .join('');
        inner += `<details class="ds-tools"><summary>已调用 ${extra.toolTrace.length} 次工具</summary>${items}</details>`;
      }
      if (extra && extra.reasoning) {
        inner += `<details class="ds-reasoning"><summary>🧠 深度思考过程</summary><div class="ds-md">${renderMarkdown(extra.reasoning)}</div></details>`;
      }
      inner += `<div class="ds-md">${renderMarkdown(text)}</div>`;
      div.innerHTML = inner;
    }

    container.appendChild(div);
    scrollToBottom();
  }

  function setStatus(text) {
    const bar = $('ds-status-bar');
    const span = $('ds-status-text');
    if (!bar || !span) return;
    if (text) {
      span.textContent = text;
      bar.classList.remove('hidden');
      setPetWorking(true, text.includes('联网') ? '联网中' : '思考中');
    } else {
      span.textContent = '';
      bar.classList.add('hidden');
      setPetWorking(false);
    }
  }

  function updateCurrentNoteLabel(note) {
    const el = $('ds-current-note-label');
    if (!el) return;
    if (note && note.title) {
      el.textContent = `当前笔记: ${note.title}`;
    } else {
      el.textContent = '当前笔记: 未选中';
    }
  }

  async function sendMessage(overrideText) {
    if (isSending) return;
    const input = $('ds-input');
    const text = (typeof overrideText === 'string' ? overrideText : input.value).trim();
    if (!text) return;

    if (typeof overrideText !== 'string') {
      input.value = '';
      input.style.height = 'auto';
    }

    isSending = true;
    $('ds-btn-send').disabled = true;
    appendMessage('user', text);
    setStatus(currentSettings.webSearch ? '🌐 联网思考中...' : '🐋 正在连接 DeepSeek...');

    try {
      const resp = await webviewApi.postMessage({ type: 'chat', text });
      if (resp && resp.ok) {
        appendMessage('assistant', resp.reply, {
          reasoning: resp.reasoning,
          toolTrace: resp.toolTrace,
        });
      } else {
        appendMessage('error', (resp && resp.error) || '请求失败，请检查网络或 API Key。');
      }
    } catch (err) {
      appendMessage('error', `通信错误: ${err && err.message ? err.message : String(err)}`);
    } finally {
      isSending = false;
      $('ds-btn-send').disabled = false;
      setStatus('');
    }
  }

  function bindEvents() {
    $('ds-btn-settings').addEventListener('click', () => {
      $('ds-settings-drawer').classList.toggle('hidden');
      $('ds-settings-status').textContent = '';
    });

    $('ds-btn-save-settings').addEventListener('click', async () => {
      const payload = {
        apiKey: $('ds-input-key').value.trim(),
        model: $('ds-select-model').value,
        baseUrl: $('ds-input-baseurl').value.trim() || 'https://api.deepseek.com',
        webSearch: $('ds-chk-websearch').checked,
        thinkingMode: $('ds-chk-thinking').checked,
        includeCurrentNoteContext: $('ds-chk-context').checked,
        confirmDelete: $('ds-chk-confirm-del').checked,
      };
      const resp = await webviewApi.postMessage({ type: 'saveSettings', settings: payload });
      if (resp && resp.ok) {
        currentSettings.model = resp.model || 'deepseek-flash';
        currentSettings.webSearch = Boolean(resp.webSearch);
        currentSettings.thinkingMode = Boolean(resp.thinkingMode);
        syncQuickPills();
        $('ds-input-key').value = '';
        if (resp.hasApiKey) {
          $('ds-input-key').placeholder = '已保存 (输入新 Key 可覆盖)';
        }
        $('ds-settings-status').textContent = '已保存 ✓';
        setTimeout(() => {
          $('ds-settings-drawer').classList.add('hidden');
        }, 550);
      }
    });

    $('ds-pill-model').addEventListener('click', async () => {
      const res = await webviewApi.postMessage({ type: 'quickToggle', key: 'model' });
      if (res && res.ok) {
        currentSettings.model = res.model;
        $('ds-select-model').value = res.model;
        syncQuickPills();
      }
    });

    $('ds-pill-search').addEventListener('click', async () => {
      const res = await webviewApi.postMessage({ type: 'quickToggle', key: 'webSearch' });
      if (res && res.ok) {
        currentSettings.webSearch = Boolean(res.value);
        $('ds-chk-websearch').checked = currentSettings.webSearch;
        syncQuickPills();
      }
    });

    $('ds-pill-think').addEventListener('click', async () => {
      const res = await webviewApi.postMessage({ type: 'quickToggle', key: 'thinkingMode' });
      if (res && res.ok) {
        currentSettings.thinkingMode = Boolean(res.value);
        $('ds-chk-thinking').checked = currentSettings.thinkingMode;
        syncQuickPills();
      }
    });

    $('ds-btn-new').addEventListener('click', async () => {
      await webviewApi.postMessage({ type: 'clearChat' });
      const box = $('ds-messages');
      const mascotSrc = ($('ds-mascot-hdr') && $('ds-mascot-hdr').src) || '';
      box.innerHTML = `
        <div class="ds-welcome">
          ${mascotSrc ? `<img class="ds-welcome-mascot" src="${mascotSrc}" alt="Whale-Girl" />` : ''}
          <div class="ds-welcome-title">已开始新对话</div>
          <div class="ds-welcome-sub">随时可以让我查笔记、写笔记，或开启 🌐 联网搜索最新信息。</div>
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
      input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    // Delegated click handler for starter chips & code-block copy buttons
    document.addEventListener('click', async (e) => {
      const copyBtn = e.target.closest('.ds-copy-btn');
      if (copyBtn) {
        const id = Number(copyBtn.getAttribute('data-code-id'));
        const raw = codeStore[id];
        if (typeof raw === 'string') {
          const ok = await copyText(raw);
          copyBtn.textContent = ok ? '已复制 ✓' : '复制失败';
          copyBtn.classList.toggle('copied', ok);
          setTimeout(() => {
            copyBtn.textContent = '复制';
            copyBtn.classList.remove('copied');
          }, 1500);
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
        if (msg.type === 'status') {
          setStatus(msg.text);
        } else if (msg.type === 'currentNoteChanged') {
          updateCurrentNoteLabel(msg.currentNote);
        }
      });
    }
  }

  async function init() {
    bindEvents();
    try {
      const data = await webviewApi.postMessage({ type: 'init' });
      if (data && data.settings) {
        const s = data.settings;
        currentSettings.model = s.model || 'deepseek-flash';
        currentSettings.webSearch = Boolean(s.webSearch);
        currentSettings.thinkingMode = Boolean(s.thinkingMode);
        $('ds-select-model').value = currentSettings.model;
        $('ds-input-baseurl').value = s.baseUrl || 'https://api.deepseek.com';
        $('ds-chk-websearch').checked = currentSettings.webSearch;
        $('ds-chk-thinking').checked = currentSettings.thinkingMode;
        $('ds-chk-context').checked = Boolean(s.includeCurrentNoteContext);
        $('ds-chk-confirm-del').checked = Boolean(s.confirmDelete);
        syncQuickPills();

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
          if (m.role === 'user' || m.role === 'assistant') {
            appendMessage(m.role, m.content);
          }
        }
      }
    } catch (err) {
      appendMessage('error', `初始化失败: ${err && err.message ? err.message : String(err)}`);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { renderMarkdown, renderLatex, codeStore };
  }
})(typeof window !== 'undefined' ? window : globalThis);
