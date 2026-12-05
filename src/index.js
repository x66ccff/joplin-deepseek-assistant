/*
 * DeepSeek Assistant for Joplin (Mobile Android & Desktop)
 * Zero external runtime dependencies — 100% auditable plain JS.
 * Directly calls the official DeepSeek API (default: deepseek-flash)
 * and exposes Joplin note CRUD tools via joplin.data.
 */

'use strict';

const SETTING_TYPE = {
  Int: 1,
  String: 2,
  Bool: 3,
  Array: 4,
  Object: 5,
  Button: 6,
};

const DEFAULT_BASE_URL = 'https://api.deepseek.com';
const DEFAULT_MODEL = 'deepseek-flash';
const MAX_TOOL_ROUNDS = 10;
const MAX_NOTE_READ_CHARS = 30000;

const SYSTEM_PROMPT = [
  'You are DeepSeek Assistant embedded directly inside the user\'s Joplin note-taking app.',
  'You have tools to browse notebooks, search notes, read notes, create notes/notebooks, edit/append notes, move notes, manage tags, and delete notes/notebooks.',
  'Guidelines:',
  '1. Reply concisely in the same language as the user (Chinese by default if the user writes Chinese).',
  '2. Before modifying or creating a note when unsure, search or inspect existing notebooks/notes first to avoid duplicates.',
  '3. When adding content to an existing note without rewriting it, prefer update_note with append_body instead of replacing the entire body.',
  '4. Joplin renders Markdown with KaTeX math: use $...$ for inline math and $$...$$ for display math blocks.',
  '5. Never delete a note or notebook without explicit user confirmation when confirm_delete protection is active.',
  '6. When referencing notes you found or modified, mention their title (and notebook if helpful).',
].join('\n');

const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'get_notebook_tree',
      description: 'List all Joplin notebooks (folders) as a hierarchy with their folder IDs and parent IDs.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'find_folder',
      description: 'Find Joplin notebooks (folders) whose title matches a keyword (case-insensitive).',
      parameters: {
        type: 'object',
        properties: {
          keyword: { type: 'string', description: 'Keyword to match against folder titles.' },
        },
        required: ['keyword'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_folder',
      description: 'List notes and subfolders inside a specific Joplin notebook (folder).',
      parameters: {
        type: 'object',
        properties: {
          folder_id: { type: 'string', description: 'The ID of the folder to list.' },
          limit: { type: 'integer', description: 'Max number of notes to return (default 50, max 100).' },
        },
        required: ['folder_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_notes',
      description: 'Search Joplin notes using full-text search (FTS). Returns matching note IDs, titles, folder IDs, and snippets.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query (supports Joplin FTS syntax like title:RL or keywords).' },
          limit: { type: 'integer', description: 'Maximum number of results (default 15, max 50).' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_current_note',
      description: 'Read the currently open/selected note in Joplin, including its ID, title, notebook ID, tags, and full Markdown body.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_note',
      description: 'Read a specific Joplin note by its note_id, returning its title, folder_id, tags, and Markdown body.',
      parameters: {
        type: 'object',
        properties: {
          note_id: { type: 'string', description: 'The Joplin note ID.' },
          offset: { type: 'integer', description: 'Optional character offset for very long notes (default 0).' },
          max_chars: { type: 'integer', description: 'Optional max characters to read (default 30000).' },
        },
        required: ['note_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_folder',
      description: 'Create a new Joplin notebook (folder).',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Title of the new notebook.' },
          parent_id: { type: 'string', description: 'Optional parent notebook ID. Omit for top-level notebook.' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_note',
      description: 'Create a new Markdown note in Joplin.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Title of the new note.' },
          body: { type: 'string', description: 'Markdown content of the note.' },
          parent_id: { type: 'string', description: 'Target notebook (folder) ID. If omitted, uses the current notebook.' },
          is_todo: { type: 'boolean', description: 'Set true to create a to-do item instead of a regular note.' },
        },
        required: ['title', 'body'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_note',
      description: 'Edit an existing Joplin note. Can update title, replace body, append_body to the end, move to another folder, or toggle todo completion.',
      parameters: {
        type: 'object',
        properties: {
          note_id: { type: 'string', description: 'The Joplin note ID to update.' },
          title: { type: 'string', description: 'Optional new title.' },
          body: { type: 'string', description: 'Optional full replacement Markdown body.' },
          append_body: { type: 'string', description: 'Optional Markdown text to append to the end of the existing body (ignored if body is also provided).' },
          parent_id: { type: 'string', description: 'Optional new notebook (folder) ID to move the note into.' },
          todo_completed: { type: 'boolean', description: 'Optional: mark a to-do note completed (true) or incomplete (false).' },
        },
        required: ['note_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'move_notes',
      description: 'Move one or more notes to a target notebook (folder).',
      parameters: {
        type: 'object',
        properties: {
          note_ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of note IDs to move.',
          },
          target_folder_id: { type: 'string', description: 'Destination notebook (folder) ID.' },
        },
        required: ['note_ids', 'target_folder_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_note',
      description: 'Delete a Joplin note by ID. If delete protection is enabled, you must first ask the user for confirmation and then call again with confirmed=true.',
      parameters: {
        type: 'object',
        properties: {
          note_id: { type: 'string', description: 'The note ID to delete.' },
          confirmed: { type: 'boolean', description: 'Set true ONLY after the user explicitly confirmed deleting this note.' },
        },
        required: ['note_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_folder',
      description: 'Delete a Joplin notebook (folder) by ID. If delete protection is enabled, you must first ask the user for confirmation and then call again with confirmed=true.',
      parameters: {
        type: 'object',
        properties: {
          folder_id: { type: 'string', description: 'The folder ID to delete.' },
          confirmed: { type: 'boolean', description: 'Set true ONLY after the user explicitly confirmed deleting this notebook.' },
        },
        required: ['folder_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'manage_note_tags',
      description: 'List, add, or remove tags on a note.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['list', 'add', 'remove'], description: 'Tag operation to perform.' },
          note_id: { type: 'string', description: 'Target note ID.' },
          tag_name: { type: 'string', description: 'Tag name (required for add and remove).' },
        },
        required: ['action', 'note_id'],
      },
    },
  },
];

async function fetchAllPaginated(joplinApi, path, query) {
  const items = [];
  let page = 1;
  while (true) {
    const res = await joplinApi.data.get(path, Object.assign({}, query, { limit: 100, page }));
    if (res && Array.isArray(res.items)) {
      items.push(...res.items);
    }
    if (!res || !res.has_more || page >= 50) {
      break;
    }
    page += 1;
  }
  return items;
}

function buildFolderTree(folders) {
  const byParent = new Map();
  for (const f of folders) {
    const pid = f.parent_id || '';
    if (!byParent.has(pid)) byParent.set(pid, []);
    byParent.get(pid).push(f);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  }

  const lines = [];
  function walk(parentId, depth) {
    const children = byParent.get(parentId) || [];
    for (const child of children) {
      lines.push(`${'  '.repeat(depth)}- ${child.title} (id: ${child.id})`);
      walk(child.id, depth + 1);
    }
  }
  walk('', 0);
  return lines.join('\n');
}

function makeSnippet(body, query) {
  const text = (body || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const q = (query || '').trim().toLowerCase().split(/\s+/)[0] || '';
  if (q) {
    const idx = text.toLowerCase().indexOf(q);
    if (idx >= 0) {
      const start = Math.max(0, idx - 60);
      const end = Math.min(text.length, idx + 140);
      return (start > 0 ? '...' : '') + text.slice(start, end) + (end < text.length ? '...' : '');
    }
  }
  return text.slice(0, 180) + (text.length > 180 ? '...' : '');
}

function formatTime(ms) {
  if (!ms) return '';
  try {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
  } catch (_) {
    return String(ms);
  }
}

async function executeJoplinTool(joplinApi, name, args, options) {
  const confirmDelete = options && options.confirmDelete !== false;
  const safeArgs = args && typeof args === 'object' ? args : {};

  switch (name) {
    case 'get_notebook_tree': {
      const folders = await fetchAllPaginated(joplinApi, ['folders'], {
        fields: ['id', 'title', 'parent_id'],
      });
      return {
        count: folders.length,
        tree: buildFolderTree(folders),
        folders,
      };
    }

    case 'find_folder': {
      const kw = String(safeArgs.keyword || '').trim().toLowerCase();
      if (!kw) return { error: 'keyword is required' };
      const folders = await fetchAllPaginated(joplinApi, ['folders'], {
        fields: ['id', 'title', 'parent_id'],
      });
      const matches = folders.filter((f) => (f.title || '').toLowerCase().includes(kw));
      return { count: matches.length, matches };
    }

    case 'list_folder': {
      const folderId = String(safeArgs.folder_id || '').trim();
      if (!folderId) return { error: 'folder_id is required' };
      const limit = Math.max(1, Math.min(100, Number(safeArgs.limit) || 50));
      const allFolders = await fetchAllPaginated(joplinApi, ['folders'], {
        fields: ['id', 'title', 'parent_id'],
      });
      const subfolders = allFolders.filter((f) => f.parent_id === folderId);
      const notesRes = await joplinApi.data.get(['folders', folderId, 'notes'], {
        fields: ['id', 'title', 'parent_id', 'updated_time', 'is_todo', 'todo_completed'],
        order_by: 'updated_time',
        order_dir: 'DESC',
        limit,
        page: 1,
      });
      const notes = (notesRes && notesRes.items ? notesRes.items : []).map((n) => ({
        id: n.id,
        title: n.title,
        updated_at: formatTime(n.updated_time),
        is_todo: Boolean(n.is_todo),
        todo_completed: Boolean(n.todo_completed),
      }));
      return {
        folder_id: folderId,
        subfolders,
        notes_count: notes.length,
        has_more: Boolean(notesRes && notesRes.has_more),
        notes,
      };
    }

    case 'search_notes': {
      const query = String(safeArgs.query || '').trim();
      if (!query) return { error: 'query is required' };
      const limit = Math.max(1, Math.min(50, Number(safeArgs.limit) || 15));
      const res = await joplinApi.data.get(['search'], {
        query,
        type: 'note',
        fields: ['id', 'title', 'parent_id', 'updated_time', 'body'],
        limit,
        page: 1,
      });
      const items = (res && res.items ? res.items : []).map((n) => ({
        id: n.id,
        title: n.title,
        parent_id: n.parent_id,
        updated_at: formatTime(n.updated_time),
        snippet: makeSnippet(n.body, query),
      }));
      return { query, count: items.length, has_more: Boolean(res && res.has_more), items };
    }

    case 'get_current_note': {
      const note = await joplinApi.workspace.selectedNote();
      if (!note) return { error: 'No note is currently selected.' };
      let tags = [];
      try {
        const tagRes = await joplinApi.data.get(['notes', note.id, 'tags'], { fields: ['id', 'title'] });
        tags = (tagRes && tagRes.items ? tagRes.items : []).map((t) => t.title);
      } catch (_) {}
      const body = note.body || '';
      const truncated = body.length > MAX_NOTE_READ_CHARS;
      return {
        id: note.id,
        title: note.title,
        parent_id: note.parent_id,
        tags,
        updated_at: formatTime(note.updated_time),
        body: truncated ? body.slice(0, MAX_NOTE_READ_CHARS) : body,
        total_chars: body.length,
        truncated,
      };
    }

    case 'read_note': {
      const noteId = String(safeArgs.note_id || '').trim();
      if (!noteId) return { error: 'note_id is required' };
      const note = await joplinApi.data.get(['notes', noteId], {
        fields: ['id', 'title', 'body', 'parent_id', 'created_time', 'updated_time', 'is_todo', 'todo_completed'],
      });
      if (!note) return { error: `Note not found: ${noteId}` };
      let tags = [];
      try {
        const tagRes = await joplinApi.data.get(['notes', noteId, 'tags'], { fields: ['id', 'title'] });
        tags = (tagRes && tagRes.items ? tagRes.items : []).map((t) => t.title);
      } catch (_) {}
      const body = note.body || '';
      const offset = Math.max(0, Number(safeArgs.offset) || 0);
      const maxChars = Math.max(500, Math.min(60000, Number(safeArgs.max_chars) || MAX_NOTE_READ_CHARS));
      const slice = body.slice(offset, offset + maxChars);
      return {
        id: note.id,
        title: note.title,
        parent_id: note.parent_id,
        tags,
        created_at: formatTime(note.created_time),
        updated_at: formatTime(note.updated_time),
        is_todo: Boolean(note.is_todo),
        todo_completed: Boolean(note.todo_completed),
        offset,
        total_chars: body.length,
        truncated: offset + slice.length < body.length,
        body: slice,
      };
    }

    case 'create_folder': {
      const title = String(safeArgs.title || '').trim();
      if (!title) return { error: 'title is required' };
      const payload = { title };
      if (safeArgs.parent_id) payload.parent_id = String(safeArgs.parent_id).trim();
      const created = await joplinApi.data.post(['folders'], null, payload);
      return { ok: true, id: created.id, title: created.title, parent_id: created.parent_id || '' };
    }

    case 'create_note': {
      const title = String(safeArgs.title || '').trim();
      const body = typeof safeArgs.body === 'string' ? safeArgs.body : '';
      if (!title) return { error: 'title is required' };
      let parentId = safeArgs.parent_id ? String(safeArgs.parent_id).trim() : '';
      if (!parentId) {
        try {
          const folder = await joplinApi.workspace.selectedFolder();
          if (folder && folder.id) parentId = folder.id;
        } catch (_) {}
      }
      const payload = { title, body };
      if (parentId) payload.parent_id = parentId;
      if (safeArgs.is_todo) payload.is_todo = 1;
      const created = await joplinApi.data.post(['notes'], null, payload);
      return { ok: true, id: created.id, title: created.title, parent_id: created.parent_id || '' };
    }

    case 'update_note': {
      const noteId = String(safeArgs.note_id || '').trim();
      if (!noteId) return { error: 'note_id is required' };
      const patch = {};
      if (typeof safeArgs.title === 'string') patch.title = safeArgs.title;
      if (typeof safeArgs.parent_id === 'string' && safeArgs.parent_id.trim()) {
        patch.parent_id = safeArgs.parent_id.trim();
      }
      if (typeof safeArgs.todo_completed === 'boolean') {
        patch.todo_completed = safeArgs.todo_completed ? Date.now() : 0;
      }
      if (typeof safeArgs.body === 'string') {
        patch.body = safeArgs.body;
      } else if (typeof safeArgs.append_body === 'string' && safeArgs.append_body.length > 0) {
        const existing = await joplinApi.data.get(['notes', noteId], { fields: ['id', 'body'] });
        const prev = (existing && existing.body) || '';
        const sep = prev && !prev.endsWith('\n') ? '\n\n' : (prev ? '\n' : '');
        patch.body = prev + sep + safeArgs.append_body;
      }
      if (Object.keys(patch).length === 0) {
        return { error: 'No fields to update were provided.' };
      }
      const updated = await joplinApi.data.put(['notes', noteId], null, patch);
      return {
        ok: true,
        id: (updated && updated.id) || noteId,
        title: (updated && updated.title) || patch.title,
        updated_fields: Object.keys(patch),
      };
    }

    case 'move_notes': {
      const noteIds = Array.isArray(safeArgs.note_ids) ? safeArgs.note_ids : [];
      const targetFolderId = String(safeArgs.target_folder_id || '').trim();
      if (!noteIds.length || !targetFolderId) {
        return { error: 'note_ids (non-empty array) and target_folder_id are required.' };
      }
      const moved = [];
      for (const rawId of noteIds) {
        const id = String(rawId).trim();
        if (!id) continue;
        await joplinApi.data.put(['notes', id], null, { parent_id: targetFolderId });
        moved.push(id);
      }
      return { ok: true, moved_count: moved.length, moved_ids: moved, target_folder_id: targetFolderId };
    }

    case 'delete_note': {
      const noteId = String(safeArgs.note_id || '').trim();
      if (!noteId) return { error: 'note_id is required' };
      const note = await joplinApi.data.get(['notes', noteId], { fields: ['id', 'title', 'parent_id'] });
      if (confirmDelete && !safeArgs.confirmed) {
        return {
          requires_confirmation: true,
          message: `Delete protection is enabled. Please ask the user to confirm deleting note "${note ? note.title : noteId}" (id: ${noteId}), then call delete_note again with confirmed=true.`,
        };
      }
      await joplinApi.data.delete(['notes', noteId]);
      return { ok: true, deleted_note_id: noteId, title: note ? note.title : '' };
    }

    case 'delete_folder': {
      const folderId = String(safeArgs.folder_id || '').trim();
      if (!folderId) return { error: 'folder_id is required' };
      const folder = await joplinApi.data.get(['folders', folderId], { fields: ['id', 'title'] });
      if (confirmDelete && !safeArgs.confirmed) {
        return {
          requires_confirmation: true,
          message: `Delete protection is enabled. Please ask the user to confirm deleting notebook "${folder ? folder.title : folderId}" (id: ${folderId}) and its contents, then call delete_folder again with confirmed=true.`,
        };
      }
      await joplinApi.data.delete(['folders', folderId]);
      return { ok: true, deleted_folder_id: folderId, title: folder ? folder.title : '' };
    }

    case 'manage_note_tags': {
      const action = String(safeArgs.action || '').trim();
      const noteId = String(safeArgs.note_id || '').trim();
      const tagName = String(safeArgs.tag_name || '').trim();
      if (!noteId) return { error: 'note_id is required' };

      if (action === 'list') {
        const res = await joplinApi.data.get(['notes', noteId, 'tags'], { fields: ['id', 'title'] });
        return { note_id: noteId, tags: (res && res.items) || [] };
      }
      if (!tagName) return { error: 'tag_name is required for add/remove' };

      const allTags = await fetchAllPaginated(joplinApi, ['tags'], { fields: ['id', 'title'] });
      let tag = allTags.find((t) => (t.title || '').toLowerCase() === tagName.toLowerCase());

      if (action === 'add') {
        if (!tag) {
          tag = await joplinApi.data.post(['tags'], null, { title: tagName });
        }
        await joplinApi.data.post(['tags', tag.id, 'notes'], null, { id: noteId });
        return { ok: true, action: 'added', note_id: noteId, tag: { id: tag.id, title: tag.title } };
      }

      if (action === 'remove') {
        if (!tag) return { error: `Tag "${tagName}" not found.` };
        await joplinApi.data.delete(['tags', tag.id, 'notes', noteId]);
        return { ok: true, action: 'removed', note_id: noteId, tag: { id: tag.id, title: tag.title } };
      }

      return { error: `Unsupported tag action: ${action}` };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function summarizeToolCall(name, args) {
  const a = args || {};
  switch (name) {
    case 'get_notebook_tree': return '查看笔记本目录';
    case 'find_folder': return `查找笔记本: ${a.keyword || ''}`;
    case 'list_folder': return `列出笔记本内容`;
    case 'search_notes': return `搜索笔记: ${a.query || ''}`;
    case 'get_current_note': return '读取当前笔记';
    case 'read_note': return `读取笔记`;
    case 'create_folder': return `新建笔记本: ${a.title || ''}`;
    case 'create_note': return `新建笔记: ${a.title || ''}`;
    case 'update_note': return a.append_body ? '追加内容到笔记' : '修改笔记';
    case 'move_notes': return `移动 ${(a.note_ids || []).length} 篇笔记`;
    case 'delete_note': return '删除笔记';
    case 'delete_folder': return '删除笔记本';
    case 'manage_note_tags': return `标签操作 (${a.action || ''}: ${a.tag_name || ''})`;
    default: return name;
  }
}

async function callDeepSeekApi({ apiKey, baseUrl, model, messages, thinkingMode, fetchFn }) {
  const cleanBase = (baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions')
    ? cleanBase
    : `${cleanBase}/chat/completions`;

  const payload = {
    model: model || DEFAULT_MODEL,
    messages,
    tools: TOOL_DEFINITIONS,
    tool_choice: 'auto',
  };

  if (thinkingMode) {
    payload.thinking = { type: 'enabled' };
  } else {
    payload.thinking = { type: 'disabled' };
  }

  const doFetch = fetchFn || fetch;
  const resp = await doFetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const rawText = await resp.text();
  let data = null;
  try {
    data = JSON.parse(rawText);
  } catch (_) {
    throw new Error(`DeepSeek API returned non-JSON (HTTP ${resp.status}): ${rawText.slice(0, 300)}`);
  }

  if (!resp.ok) {
    const msg = (data && data.error && data.error.message) || rawText.slice(0, 300);
    throw new Error(`DeepSeek API error (HTTP ${resp.status}): ${msg}`);
  }

  return data;
}

async function runAgentTurn({
  joplinApi,
  history,
  userText,
  settings,
  onStatus,
  fetchFn,
}) {
  if (!settings.apiKey || !settings.apiKey.trim()) {
    throw new Error('请先点击右上角 ⚙️ 填写你的 DeepSeek API Key。');
  }

  let currentNoteHint = '';
  if (settings.includeCurrentNoteContext) {
    try {
      const note = await joplinApi.workspace.selectedNote();
      if (note && note.id) {
        currentNoteHint = `\n[Current open note context: title="${note.title}", id="${note.id}", folder_id="${note.parent_id || ''}"]`;
      }
    } catch (_) {}
  }

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT + currentNoteHint },
    ...history,
    { role: 'user', content: userText },
  ];

  const toolTrace = [];
  let finalReply = '';
  let finalReasoning = '';

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    if (onStatus) onStatus(round === 0 ? 'DeepSeek 思考中...' : `DeepSeek 整理结果中 (第 ${round + 1} 轮)...`);

    const data = await callDeepSeekApi({
      apiKey: settings.apiKey.trim(),
      baseUrl: settings.baseUrl,
      model: settings.model,
      messages,
      thinkingMode: settings.thinkingMode,
      fetchFn,
    });

    const choice = data && data.choices && data.choices[0];
    if (!choice || !choice.message) {
      throw new Error('DeepSeek API 返回内容为空。');
    }

    const assistantMsg = choice.message;
    if (assistantMsg.reasoning_content) {
      finalReasoning = finalReasoning
        ? `${finalReasoning}\n\n---\n\n${assistantMsg.reasoning_content}`
        : assistantMsg.reasoning_content;
    }

    const toolCalls = Array.isArray(assistantMsg.tool_calls) ? assistantMsg.tool_calls : [];

    if (toolCalls.length === 0) {
      finalReply = assistantMsg.content || '';
      break;
    }

    // Preserve assistant message (including reasoning_content if present) for tool-call turn
    const turnMsg = {
      role: 'assistant',
      content: assistantMsg.content || '',
      tool_calls: toolCalls,
    };
    if (assistantMsg.reasoning_content) {
      turnMsg.reasoning_content = assistantMsg.reasoning_content;
    }
    messages.push(turnMsg);

    for (const tc of toolCalls) {
      const fnName = tc.function && tc.function.name;
      let parsedArgs = {};
      try {
        parsedArgs = tc.function && tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
      } catch (e) {
        parsedArgs = {};
      }

      const label = summarizeToolCall(fnName, parsedArgs);
      if (onStatus) onStatus(`🔧 ${label}...`);

      let toolResult;
      try {
        toolResult = await executeJoplinTool(joplinApi, fnName, parsedArgs, {
          confirmDelete: settings.confirmDelete,
        });
      } catch (err) {
        toolResult = { error: err && err.message ? err.message : String(err) };
      }

      toolTrace.push({
        name: fnName,
        label,
        ok: !toolResult || !toolResult.error,
        requiresConfirmation: Boolean(toolResult && toolResult.requires_confirmation),
      });

      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: JSON.stringify(toolResult),
      });
    }
  }

  if (!finalReply) {
    finalReply = '（已完成工具调用，但模型未返回进一步文字说明。）';
  }

  return {
    reply: finalReply,
    reasoning: finalReasoning,
    toolTrace,
  };
}

function buildPanelHtml() {
  return `
<div id="ds-root">
  <header class="ds-header">
    <div class="ds-title-wrap">
      <span class="ds-title">DeepSeek</span>
      <span id="ds-model-badge" class="ds-badge">deepseek-flash</span>
    </div>
    <div class="ds-actions">
      <button id="ds-btn-new" class="ds-icon-btn" title="新对话">新对话</button>
      <button id="ds-btn-settings" class="ds-icon-btn" title="设置">⚙️</button>
    </div>
  </header>

  <section id="ds-settings-drawer" class="ds-settings hidden">
    <div class="ds-field">
      <label for="ds-input-key">DeepSeek API Key</label>
      <input id="ds-input-key" type="password" placeholder="sk-..." autocomplete="off" />
    </div>
    <div class="ds-field">
      <label for="ds-select-model">模型 (默认 Flash)</label>
      <select id="ds-select-model">
        <option value="deepseek-flash">deepseek-flash (V4.1 Flash · 默认快速)</option>
        <option value="deepseek-v4-pro">deepseek-v4-pro (V4 Pro · 深度推理)</option>
      </select>
    </div>
    <div class="ds-field">
      <label for="ds-input-baseurl">API Base URL (官方默认无需修改)</label>
      <input id="ds-input-baseurl" type="text" placeholder="https://api.deepseek.com" />
    </div>
    <div class="ds-toggles">
      <label class="ds-check"><input id="ds-chk-thinking" type="checkbox" /> 深度思考模式 (Thinking)</label>
      <label class="ds-check"><input id="ds-chk-context" type="checkbox" checked /> 自动附带当前笔记信息</label>
      <label class="ds-check"><input id="ds-chk-confirm-del" type="checkbox" checked /> 删除笔记前二次确认</label>
    </div>
    <div class="ds-settings-footer">
      <span id="ds-settings-status" class="ds-hint"></span>
      <button id="ds-btn-save-settings" class="ds-primary-btn">保存设置</button>
    </div>
  </section>

  <div id="ds-context-bar" class="ds-context-bar">
    <span id="ds-current-note-label">当前笔记: 加载中...</span>
    <button id="ds-btn-refresh-note" class="ds-mini-btn">刷新</button>
  </div>

  <main id="ds-messages" class="ds-messages">
    <div class="ds-welcome">
      <div class="ds-welcome-title">你好！我是 DeepSeek 笔记助手</div>
      <div class="ds-welcome-sub">支持直接查询、阅读、新建、修改、移动和删除你的 Joplin 笔记。</div>
      <div class="ds-chips">
        <button class="ds-chip" data-prompt="帮我总结当前打开的这篇笔记的核心要点">总结当前笔记</button>
        <button class="ds-chip" data-prompt="帮我查看一下我的所有笔记本目录结构">查看笔记本目录</button>
        <button class="ds-chip" data-prompt="帮我搜索最近的笔记">搜索笔记</button>
      </div>
    </div>
  </main>

  <div id="ds-status-bar" class="ds-status hidden"></div>

  <footer class="ds-composer">
    <textarea id="ds-input" rows="1" placeholder="输入问题或笔记指令，例如：帮我把这篇笔记整理成要点..."></textarea>
    <button id="ds-btn-send" class="ds-send-btn">发送</button>
  </footer>
</div>
`;
}

if (typeof joplin !== 'undefined' && joplin && joplin.plugins) {
  joplin.plugins.register({
    onStart: async function () {
      await joplin.settings.registerSection('deepseekAssistant', {
        label: 'DeepSeek Assistant',
        iconName: 'fas fa-robot',
        description: '直接连接官方 DeepSeek API (默认 deepseek-flash)，让模型读写你的 Joplin 笔记。',
      });

      await joplin.settings.registerSettings({
        apiKey: {
          value: '',
          type: SETTING_TYPE.String,
          section: 'deepseekAssistant',
          public: true,
          secure: true,
          label: 'DeepSeek API Key',
          description: '官方 DeepSeek API Key (sk-...)，也可直接在插件面板右上角 ⚙️ 中填写。',
        },
        model: {
          value: DEFAULT_MODEL,
          type: SETTING_TYPE.String,
          section: 'deepseekAssistant',
          public: true,
          isEnum: true,
          options: {
            'deepseek-flash': 'deepseek-flash (DeepSeek V4.1 Flash · 默认)',
            'deepseek-v4-pro': 'deepseek-v4-pro (DeepSeek V4 Pro)',
          },
          label: 'Model',
        },
        baseUrl: {
          value: DEFAULT_BASE_URL,
          type: SETTING_TYPE.String,
          section: 'deepseekAssistant',
          public: true,
          advanced: true,
          label: 'API Base URL',
          description: '默认为官方地址 https://api.deepseek.com',
        },
        thinkingMode: {
          value: false,
          type: SETTING_TYPE.Bool,
          section: 'deepseekAssistant',
          public: true,
          label: '启用深度思考模式 (Thinking)',
        },
        includeCurrentNoteContext: {
          value: true,
          type: SETTING_TYPE.Bool,
          section: 'deepseekAssistant',
          public: true,
          label: '自动附带当前打开笔记的标题与 ID',
        },
        confirmDelete: {
          value: true,
          type: SETTING_TYPE.Bool,
          section: 'deepseekAssistant',
          public: true,
          label: '删除笔记或笔记本前要求确认',
        },
      });

      async function loadSettings() {
        return {
          apiKey: await joplin.settings.value('apiKey'),
          model: (await joplin.settings.value('model')) || DEFAULT_MODEL,
          baseUrl: (await joplin.settings.value('baseUrl')) || DEFAULT_BASE_URL,
          thinkingMode: Boolean(await joplin.settings.value('thinkingMode')),
          includeCurrentNoteContext: Boolean(await joplin.settings.value('includeCurrentNoteContext')),
          confirmDelete: Boolean(await joplin.settings.value('confirmDelete')),
        };
      }

      const panel = await joplin.views.panels.create('deepseek_assistant_panel');
      await joplin.views.panels.setHtml(panel, buildPanelHtml());
      await joplin.views.panels.addScript(panel, './webview.css');
      await joplin.views.panels.addScript(panel, './webview.js');

      let chatHistory = [];

      function safePostMessage(msg) {
        try {
          joplin.views.panels.postMessage(panel, msg);
        } catch (_) {}
      }

      await joplin.views.panels.onMessage(panel, async (message) => {
        if (!message || !message.type) return null;

        if (message.type === 'init') {
          const settings = await loadSettings();
          let currentNote = null;
          try {
            const n = await joplin.workspace.selectedNote();
            if (n) currentNote = { id: n.id, title: n.title };
          } catch (_) {}
          return {
            settings: {
              hasApiKey: Boolean(settings.apiKey && settings.apiKey.trim()),
              apiKeyMasked: settings.apiKey ? `${settings.apiKey.slice(0, 5)}...${settings.apiKey.slice(-4)}` : '',
              model: settings.model,
              baseUrl: settings.baseUrl,
              thinkingMode: settings.thinkingMode,
              includeCurrentNoteContext: settings.includeCurrentNoteContext,
              confirmDelete: settings.confirmDelete,
            },
            currentNote,
            history: chatHistory,
          };
        }

        if (message.type === 'getCurrentNote') {
          try {
            const n = await joplin.workspace.selectedNote();
            return { currentNote: n ? { id: n.id, title: n.title } : null };
          } catch (_) {
            return { currentNote: null };
          }
        }

        if (message.type === 'saveSettings') {
          const s = message.settings || {};
          if (typeof s.apiKey === 'string' && s.apiKey.trim().length > 0) {
            await joplin.settings.setValue('apiKey', s.apiKey.trim());
          }
          if (typeof s.model === 'string' && s.model.trim()) {
            await joplin.settings.setValue('model', s.model.trim());
          }
          if (typeof s.baseUrl === 'string' && s.baseUrl.trim()) {
            await joplin.settings.setValue('baseUrl', s.baseUrl.trim());
          }
          if (typeof s.thinkingMode === 'boolean') {
            await joplin.settings.setValue('thinkingMode', s.thinkingMode);
          }
          if (typeof s.includeCurrentNoteContext === 'boolean') {
            await joplin.settings.setValue('includeCurrentNoteContext', s.includeCurrentNoteContext);
          }
          if (typeof s.confirmDelete === 'boolean') {
            await joplin.settings.setValue('confirmDelete', s.confirmDelete);
          }
          const updated = await loadSettings();
          return {
            ok: true,
            hasApiKey: Boolean(updated.apiKey && updated.apiKey.trim()),
            model: updated.model,
          };
        }

        if (message.type === 'clearChat') {
          chatHistory = [];
          return { ok: true };
        }

        if (message.type === 'chat') {
          const userText = String(message.text || '').trim();
          if (!userText) return { error: '请输入内容。' };

          try {
            const settings = await loadSettings();
            const result = await runAgentTurn({
              joplinApi: joplin,
              history: chatHistory,
              userText,
              settings,
              onStatus: (text) => safePostMessage({ type: 'status', text }),
            });

            chatHistory.push({ role: 'user', content: userText });
            chatHistory.push({ role: 'assistant', content: result.reply });
            if (chatHistory.length > 30) {
              chatHistory = chatHistory.slice(chatHistory.length - 30);
            }

            return {
              ok: true,
              reply: result.reply,
              reasoning: result.reasoning,
              toolTrace: result.toolTrace,
            };
          } catch (err) {
            return {
              ok: false,
              error: err && err.message ? err.message : String(err),
            };
          }
        }

        return null;
      });

      // Notify panel when user switches notes
      try {
        await joplin.workspace.onNoteSelectionChange(async () => {
          try {
            const n = await joplin.workspace.selectedNote();
            safePostMessage({
              type: 'currentNoteChanged',
              currentNote: n ? { id: n.id, title: n.title } : null,
            });
          } catch (_) {}
        });
      } catch (_) {}

      // Register toggle command & optional toolbar button
      try {
        await joplin.commands.register({
          name: 'deepseekAssistant.togglePanel',
          label: 'DeepSeek Assistant',
          iconName: 'fas fa-robot',
          execute: async () => {
            const isVisible = await joplin.views.panels.visible(panel);
            await joplin.views.panels.show(panel, !isVisible);
          },
        });
        await joplin.views.toolbarButtons.create(
          'deepseekAssistantBtn',
          'deepseekAssistant.togglePanel',
          'noteToolbar'
        );
      } catch (_) {}
    },
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TOOL_DEFINITIONS,
    SYSTEM_PROMPT,
    executeJoplinTool,
    callDeepSeekApi,
    runAgentTurn,
    buildFolderTree,
    makeSnippet,
  };
}
