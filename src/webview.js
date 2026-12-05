/* DeepSeek Assistant WebView UI script (Mobile & Desktop) */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  let isSending = false;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Minimal safe Markdown-to-HTML renderer (zero external libraries, XSS-safe)
  function renderMarkdown(text) {
    const src = String(text || '');
    const codeBlocks = [];
    let safe = escapeHtml(src);

    safe = safe.replace(/```([\w-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${code.trimEnd()}</code></pre>`);
      return `@@CODEBLOCK_${idx}@@`;
    });

    const lines = safe.split('\n');
    const out = [];
    let inUl = false;
    let inOl = false;

    function closeLists() {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (inOl) { out.push('</ol>'); inOl = false; }
    }

    function inlineFmt(s) {
      return s
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');
    }

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/^@@CODEBLOCK_\d+@@$/.test(line.trim())) {
        closeLists();
        out.push(line.trim());
        continue;
      }
      const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        const lvl = hMatch[1].length;
        out.push(`<h${lvl} style="margin:6px 0 4px;">${inlineFmt(hMatch[2])}</h${lvl}>`);
        continue;
      }
      const ulMatch = line.match(/^\s*[-*]\s+(.+)$/);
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
      if (line.trim() === '') {
        continue;
      }
      out.push(`<p>${inlineFmt(line)}</p>`);
    }
    closeLists();

    let html = out.join('\n');
    for (let i = 0; i < codeBlocks.length; i += 1) {
      html = html.replace(`@@CODEBLOCK_${i}@@`, codeBlocks[i]);
    }
    return html;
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

    if (role === 'user') {
      div.textContent = text;
    } else if (role === 'error') {
      div.textContent = text;
    } else {
      let inner = '';
      if (extra && Array.isArray(extra.toolTrace) && extra.toolTrace.length > 0) {
        const items = extra.toolTrace
          .map((t) => `<div class="ds-tool-item">${t.ok ? '✅' : '⚠️'} ${escapeHtml(t.label)}</div>`)
          .join('');
        inner += `<details class="ds-tools"><summary>已调用 ${extra.toolTrace.length} 次笔记工具</summary>${items}</details>`;
      }
      if (extra && extra.reasoning) {
        inner += `<details class="ds-reasoning"><summary>深度思考过程</summary><div class="ds-md">${renderMarkdown(extra.reasoning)}</div></details>`;
      }
      inner += `<div class="ds-md">${renderMarkdown(text)}</div>`;
      div.innerHTML = inner;
    }

    container.appendChild(div);
    scrollToBottom();
  }

  function setStatus(text) {
    const bar = $('ds-status-bar');
    if (!bar) return;
    if (text) {
      bar.textContent = text;
      bar.classList.remove('hidden');
    } else {
      bar.textContent = '';
      bar.classList.add('hidden');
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
    setStatus('正在连接 DeepSeek...');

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
        thinkingMode: $('ds-chk-thinking').checked,
        includeCurrentNoteContext: $('ds-chk-context').checked,
        confirmDelete: $('ds-chk-confirm-del').checked,
      };
      const resp = await webviewApi.postMessage({ type: 'saveSettings', settings: payload });
      if (resp && resp.ok) {
        $('ds-model-badge').textContent = resp.model || 'deepseek-flash';
        $('ds-input-key').value = '';
        if (resp.hasApiKey) {
          $('ds-input-key').placeholder = '已保存 (输入新 Key 可覆盖)';
        }
        $('ds-settings-status').textContent = '已保存 ✓';
        setTimeout(() => {
          $('ds-settings-drawer').classList.add('hidden');
        }, 600);
      }
    });

    $('ds-btn-new').addEventListener('click', async () => {
      await webviewApi.postMessage({ type: 'clearChat' });
      const box = $('ds-messages');
      box.innerHTML = `
        <div class="ds-welcome">
          <div class="ds-welcome-title">已开始新对话</div>
          <div class="ds-welcome-sub">你可以随时让我搜索、阅读、新建或编辑你的 Joplin 笔记。</div>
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

    document.addEventListener('click', (e) => {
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
        $('ds-model-badge').textContent = s.model || 'deepseek-flash';
        $('ds-select-model').value = s.model || 'deepseek-flash';
        $('ds-input-baseurl').value = s.baseUrl || 'https://api.deepseek.com';
        $('ds-chk-thinking').checked = Boolean(s.thinkingMode);
        $('ds-chk-context').checked = Boolean(s.includeCurrentNoteContext);
        $('ds-chk-confirm-del').checked = Boolean(s.confirmDelete);
        if (s.hasApiKey) {
          $('ds-input-key').placeholder = `已配置 (${s.apiKeyMasked})，留空保持不变`;
        } else {
          // Open settings automatically on first run when no API key is configured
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
