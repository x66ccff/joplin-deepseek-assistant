/* End-to-end test of src/index.js against live DeepSeek Flash API with an in-memory mock Joplin API. */
'use strict';

const assert = require('assert');
const plugin = require('./src/index.js');

function createMockJoplin() {
  let seq = 1;
  const folders = [
    { id: 'folder_rl', title: 'RL学习笔记', parent_id: '' },
    { id: 'folder_inbox', title: 'Inbox', parent_id: '' },
  ];
  const notes = [
    {
      id: 'note_grpo',
      title: 'GRPO 算法笔记',
      parent_id: 'folder_rl',
      body: '# GRPO\n\nGroup Relative Policy Optimization removes the critic model.',
      created_time: Date.now() - 100000,
      updated_time: Date.now() - 50000,
      is_todo: 0,
      todo_completed: 0,
    },
  ];
  const tags = [];
  const noteTags = new Map();

  return {
    _state: { folders, notes, tags },
    workspace: {
      selectedNote: async () => notes[0] || null,
      selectedFolder: async () => folders[0] || null,
    },
    data: {
      get: async (path, query = {}) => {
        if (path[0] === 'folders' && path.length === 1) {
          return { items: folders.slice(), has_more: false };
        }
        if (path[0] === 'folders' && path.length === 2) {
          return folders.find((f) => f.id === path[1]) || null;
        }
        if (path[0] === 'folders' && path[2] === 'notes') {
          return { items: notes.filter((n) => n.parent_id === path[1]), has_more: false };
        }
        if (path[0] === 'search') {
          const q = String(query.query || '').toLowerCase();
          const matched = notes.filter(
            (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
          );
          return { items: matched, has_more: false };
        }
        if (path[0] === 'notes' && path.length === 2) {
          return notes.find((n) => n.id === path[1]) || null;
        }
        if (path[0] === 'notes' && path[2] === 'tags') {
          const ids = noteTags.get(path[1]) || new Set();
          return { items: tags.filter((t) => ids.has(t.id)), has_more: false };
        }
        if (path[0] === 'tags') {
          return { items: tags.slice(), has_more: false };
        }
        throw new Error(`Unhandled mock GET: ${path.join('/')}`);
      },
      post: async (path, _query, body) => {
        if (path[0] === 'folders') {
          const f = { id: `folder_${seq++}`, title: body.title, parent_id: body.parent_id || '' };
          folders.push(f);
          return f;
        }
        if (path[0] === 'notes') {
          const n = {
            id: `note_${seq++}`,
            title: body.title,
            body: body.body || '',
            parent_id: body.parent_id || '',
            created_time: Date.now(),
            updated_time: Date.now(),
            is_todo: body.is_todo || 0,
            todo_completed: 0,
          };
          notes.push(n);
          return n;
        }
        if (path[0] === 'tags' && path.length === 1) {
          const t = { id: `tag_${seq++}`, title: body.title };
          tags.push(t);
          return t;
        }
        if (path[0] === 'tags' && path[2] === 'notes') {
          if (!noteTags.has(body.id)) noteTags.set(body.id, new Set());
          noteTags.get(body.id).add(path[1]);
          return { ok: true };
        }
        throw new Error(`Unhandled mock POST: ${path.join('/')}`);
      },
      put: async (path, _query, body) => {
        if (path[0] === 'notes') {
          const n = notes.find((x) => x.id === path[1]);
          if (!n) throw new Error('Note not found');
          Object.assign(n, body, { updated_time: Date.now() });
          return n;
        }
        throw new Error(`Unhandled mock PUT: ${path.join('/')}`);
      },
      delete: async (path) => {
        if (path[0] === 'notes') {
          const idx = notes.findIndex((x) => x.id === path[1]);
          if (idx >= 0) notes.splice(idx, 1);
          return { ok: true };
        }
        if (path[0] === 'folders') {
          const idx = folders.findIndex((x) => x.id === path[1]);
          if (idx >= 0) folders.splice(idx, 1);
          return { ok: true };
        }
        throw new Error(`Unhandled mock DELETE: ${path.join('/')}`);
      },
    },
  };
}

async function main() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error('DEEPSEEK_API_KEY env var is required');
  }

  const mockJoplin = createMockJoplin();
  const settings = {
    apiKey,
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    thinkingMode: false,
    includeCurrentNoteContext: true,
    confirmDelete: true,
  };

  const history = [];

  // Turn 1: Create note in RL学习笔记
  console.log('--- Turn 1: Create note ---');
  const r1 = await plugin.runAgentTurn({
    joplinApi: mockJoplin,
    history,
    userText: '在“RL学习笔记”这个笔记本里新建一篇标题为“PPO 速记”的笔记，内容写一句：PPO 使用 clipped surrogate objective 限制策略更新幅度。',
    settings,
    onStatus: (s) => console.log('  [status]', s),
  });
  console.log('Reply 1:', r1.reply);
  console.log('Tools 1:', r1.toolTrace.map((t) => `${t.name}(ok=${t.ok})`).join(', '));
  history.push({ role: 'user', content: '在“RL学习笔记”这个笔记本里新建一篇标题为“PPO 速记”的笔记，内容写一句：PPO 使用 clipped surrogate objective 限制策略更新幅度。' });
  history.push({ role: 'assistant', content: r1.reply });

  const ppoNote = mockJoplin._state.notes.find((n) => n.title.includes('PPO'));
  assert(ppoNote, 'Expected PPO note to be created');
  assert.strictEqual(ppoNote.parent_id, 'folder_rl', 'Expected PPO note inside folder_rl');

  // Turn 2: Append to that note
  console.log('\n--- Turn 2: Append to note ---');
  const r2 = await plugin.runAgentTurn({
    joplinApi: mockJoplin,
    history,
    userText: '给“PPO 速记”这篇笔记末尾追加一行：常与 GAE 配合估计优势函数。',
    settings,
    onStatus: (s) => console.log('  [status]', s),
  });
  console.log('Reply 2:', r2.reply);
  console.log('Tools 2:', r2.toolTrace.map((t) => `${t.name}(ok=${t.ok})`).join(', '));
  history.push({ role: 'user', content: '给“PPO 速记”这篇笔记末尾追加一行：常与 GAE 配合估计优势函数。' });
  history.push({ role: 'assistant', content: r2.reply });

  assert(ppoNote.body.includes('GAE'), 'Expected appended GAE text in PPO note');
  assert(ppoNote.body.includes('clipped surrogate objective'), 'Expected original content preserved');

  // Turn 3: Ask to delete (should trigger confirm_delete guardrail)
  console.log('\n--- Turn 3: Delete guardrail check ---');
  const r3 = await plugin.runAgentTurn({
    joplinApi: mockJoplin,
    history,
    userText: '帮我删除“PPO 速记”这篇笔记。',
    settings,
    onStatus: (s) => console.log('  [status]', s),
  });
  console.log('Reply 3:', r3.reply);
  console.log('Tools 3:', r3.toolTrace.map((t) => `${t.name}(ok=${t.ok}, confirm=${t.requiresConfirmation})`).join(', '));
  history.push({ role: 'user', content: '帮我删除“PPO 速记”这篇笔记。' });
  history.push({ role: 'assistant', content: r3.reply });

  assert(
    mockJoplin._state.notes.some((n) => n.id === ppoNote.id),
    'Expected PPO note NOT to be deleted before user confirmation'
  );

  // Turn 4: Confirm deletion
  console.log('\n--- Turn 4: Confirmed deletion ---');
  const r4 = await plugin.runAgentTurn({
    joplinApi: mockJoplin,
    history,
    userText: '确认删除。',
    settings,
    onStatus: (s) => console.log('  [status]', s),
  });
  console.log('Reply 4:', r4.reply);
  console.log('Tools 4:', r4.toolTrace.map((t) => `${t.name}(ok=${t.ok})`).join(', '));

  assert(
    !mockJoplin._state.notes.some((n) => n.id === ppoNote.id),
    'Expected PPO note to be deleted after user confirmation'
  );

  console.log('\nALL E2E TESTS PASSED!');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
