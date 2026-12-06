/*
 * DeepSeek Assistant for Joplin (Mobile Android & Desktop) v1.1.0
 * Zero external runtime dependencies — 100% auditable plain JS.
 * Features:
 * - Official DeepSeek API (default: deepseek-flash, optional: deepseek-v4-pro)
 * - Native DeepSeek Web Search (deepseek_web_search & deepseek_read_url)
 * - Full Joplin note CRUD tools via joplin.data
 * - dsh-go companion style UI with 8-bit pixel whale-girl mascot
 * - Markdown tables, code block copy button, offline LaTeX math rendering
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

// 8-bit pixel whale-girl x Joplin transparent PNG (61x61 native pixels)
const ICON_DATA_URI = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAD0AAAA9CAYAAAAeYmHpAAASBUlEQVR4nO2bCZhV1ZHHf+fe++573exExJAoIgFEVlEUxQUFFNmMIIkmCo5mNO5LiDFqdHSMmRgxoqKi6DjRuCIoAi0gi20woghKI4sCoiAqS7P18pZ7T81X5z5QJ19UNA3GSX3f++jmnXPurVNV//pXndPwL/n/IWa3PCXdXQwe6MczSO3Lu+e5f0dMXS6eadBJLryzjClTX8FIhsD3ETw+WjyDjYtv3WOKB3W5ePfew8nbNMaGLH/2aixC09Z9aNLxeDYtf1Gk8Jr51im9Zs0mNkx9lWXjB+9UrnJZBWGYEZGIPSVeXS4epjIYI3/z/1vfmw7RQvOtVHrNksnYOIamP/yM5rVbX//2AllJ405SW5vB2BjjCTa356xbZ5LNi1gReWziy+IFHSRbEKnNxrKtOpJc3spTE16Ult0uklwkko9F8Dv+re//M4kJu0pNbSRbayLZVm1l2qw3ZfWHW53CW6pEqqtjeXvVetleE0ttTUGqqyLZti0SUl3+CRX3DpTYisx8abls2iLOupj9xc90FYJ2Yvz2gt9W8NoIwQ8E/wdy9DE/kS3VBdleK1I+b4Wbr+vsrlc2X2ty0Em2b1/o8DDlQzrdHoKmdBx6HdZajDFEkcX3wBiQuIDxQ9bNn8Tm919n1pxxHNmjC7lshPE9GjbqBPkldR735mvNTnWSOeWP8LOzzmff7peytZAmS+CU/Xj5fIYN6U75W4IV8ATmPtSfI8+cgPgBxg9oYDcx78krmfvKTKqrqzmx37lI/g3zzU1ZwcFy2OCR9Dr6bL7T4TwqCw3JScJ1gupKFkwbSfkig+d5aKq2ROSzeV68vx+Bb5DYsk2a0H7YWPr1G8EJ/S6i20nnO2zgm6i0CVrLoSeP5NUZZVw7diIba7cy9JQeeCZHCp+eHSICX8dJ4uY6R3yuG/2M84KZ9w/CRJZ1S2bjEXBgv9+g27Jd6tPjhyPx0m3km2dprwG1sc9NY26lxqSoqaliU7aKEwb0BLFkMtYNO6F/N0wkHN6zI22aePi5rYjEmHwNLz3YhwfuuIK+A3oQ+I3ocMqNvD3tfjbnfaykqEsxX2XS4UP+W+Y9cy/dfvwbstaSivNEeHipUiomjOKyy/tz1a9+zi2TKxGBGWVzMTSkYuI1bPhwLp6JieOYfBzQpfeN7NP+KAdk3yspsGZTDQ39al6Z8DPzjbG0CbtKZT6DCUKykaKyTyrw8IISKp65lQ8ePZ16oQUbMePZBcwoWwjSgNhGGMnyxpsrdiJ7OhBK0iGP3zoAE0dsz1aBsWzJlUB4qHxjlBaT4p054+gw5GqMF7B52cvUkqLi2btY99T5ND+oPU2tQSG7d6e8i2Xl39pE6NW6CW1zmxgw8Oydj3/0/ssZcdoI4rjAlkJ9lky5A+OrkeuuCvN2dYIveY4dfO5Oa/leyFtT7ufjx4exzw/2wwYeJTZPxbK1DO7dDis5N87Dx8R5SmvfZUiX1syZtwLPg3zVWnJ+EwLPx/cytO33C5ZOv1dbEN8MpU3QRnr+9GZMkCCySmRiyu6+hL3atCF94BBK2w5i2XtL6VrYwAfzFjDr35tQmqvESoF0g0bsO/TX3HTPA/z45J+xpWI5fXoNpZC3vDD2RDcmVa8E4iw3PTAex+D2tNJnj5rG5nxALD6eCRARPl40nb7dGxN0uZRCsDdRuC93jF9K433rMbBtSNP9S9j0wtUsnXgtZwwdSN7/PlUlLRHP0LXXAD564hpWL57lYnn6QwPwVc3S5jwxpYIr753GHlM6VdJWDhn8gMx7eRleFOOZtCsV1W3xoVWPYTz2+Fii3HwkOx9ipZ4eDdu3chvz9oInKMy7jbhefaLsXxl58cluzH1PTMArCQlDZXFCLq+RrHw1QIwwrXwlnU+6T/ySVrLblT7i1NHUhM3wiLnh5/thc1uIfWVbaiBDaaY+w4Z0ISg5BJM5zPFsVcpaDw9BjMHWLyE24IXduPX2iW7Dhg46jKYH7O/YmeOqFnwFwZoK/EItksth632XHsNG7+YeWfpgefD2fqQ9iGtrWb5qNX5YHxML2hRRXF5UPhYjHhddeR1rVi9n7Zr16LtvXPkhUiPs1aG5s2Qmnab3D0+hXuPmPPfQ/aSoIg4DcoUc1jeEagJTcOnu9+e3pmOnAymk0tRa6Di+h9iaV8zuUTq30LRp3lmcK7sZKY4+ZSRGGiBE+CbCpDLYVW9y12/Pxfjf4+Kz+yDG0qz13ogYp7CH4bTebTnjktuQGAo184nef42YkHRY33lG/wvKwAvwgmb063cmvp9C4girgZ6tMLvVvSWqMLawyFhboPPAq3nx8RvAxPi+T/jdw1hXsZl49iqyf36QwrJx3PbLYYyfsYzYetzz+Esursc+87pTNrvoHqpf+CN2/PPEc9Zw3R8eYmD/w9xzonzM4omjmFj+Au37XYWQR5/7j1RYZdcXS3cX4lo69L8WyTTA2ALLn7uRqjfvIZVKOWalyKyWCw++lKr5o2hwyAXkK/7HKS/kcAnPC9hqm9D8oFNZvaacwSNn08jW8Kuz25PZuw3HH3wUxHXTQDS7Mri0USfJZ1PMm1/G+KemMH1lM/I5GNBmLS0aFNi2tZLNldu46fJhhAFYPcXxUtioQOB5FPLCL/7wMC1btURiYdUH22jcshUDTj2H866fgqwtZ9wd5/LLW+Yxb9IdGG8rhZpl7h3Tpe0lV7N0NzcW/W5y2PCp8tysN2TvdiNk/ebtri0UhB0lv/I1iZfNlWjpXyReuUDOH3iKbHr+SVk/5THZ8OzDsmnK4+4z5srrdo6Nl70s0Tuvuh5Z9+HTxUt1lgmT58teHa8Qr/QIOXjok9L19OfEzxwrpHpK59PLxAvby2474Thm8C1S851u3HdNZ7ZsqqRy7TL6X1TGoWfdzYLHr2dzxZvsdWB7Nrz7Hnu12IdZ1R0YNCGNxcezHuILngjRuhQX1ObYXvkR9Zu3YNs7yxzJSYURPc64kd89+T4HdDmcjW9P5ZZLO1CVOoDrxKdi6mimjjmOU3NXEomVRS+MIr/9s20lv34nsVGaLn3OpmLWaOKa5eZrKd33p2fx9KSFNKkf0rX9mbQ5ZxybTJrrRrajcOWhLHqpjMP9FdTLZmly7PX8/pUprklgggCrPW9jEAMhPUl1OYYtT11Odns1m8P9uOeN2dRITGkQUvBKGTXqHQ664HlOPHEYU8rG4Xt5yEekAsOkB35E3/Ne4JCBN/HXx4YkCmS6iyXFQf2vop5fRU2cVjj5XDFfqHG6swy/+WluHrEX+7boTvNhD9G6teH00zvx9tvbqS2kefA/b8Ju3ar9A8699b/wgzB5Ie0FmBSefuEZsrV5wrThrot/gWdCYsly1m9/R8NGpeRsimaZGlrsm2HajA94de5a1k+6mIWLXqRzpx/x8UfPY6Sg+nPFzU8z/pHp2A2Pmi6nTZJD99tITb7A6Gt+TN8LplPx3H9gs0u+mqVN0E4OHnY7C+evJP1v+2BIkWnQlDPP2I+0D5OfzxKR4/s9L0YcTfGZNqcKI6LkKjmLLm67prcEvWP2PekaPKwjMDNf1vHbXLdE1/zVZfU49vi9WbDYYEmzfv1GCEoYeEk5U0b3JG0i7r7+dN7+uDFvPL1WJo/pQ8boCUpIjU1RoPQLM7H53G+DdtLlJ3cy6c6+LF1QwQ3jI5p3CGjYOKT8pcA1/WLjOQKhBYMqrYo5d1YFPa2JPcel3UGeD14hdjU5fpw0DG2yKY6+OJjy6H9sno2bhFULKxl9bnOsyfDruxZzwsE5LhnR29FZJT33/mkuF47o6dbQ3x+dvpLLzjwbos9Pdd7nK62MyFLq60OEfL6S/n1aMWvWKkR7umrB4vKq8CeLea4g8W2AFxvXHlK7+a7TorW1BfFcW9gpbPX/krjXHtrs8vfodXwLxPeIlM2VNOSvj17Ns/My1LiOa/Kknw8/Iqnr/YC+F87i4cnvf6HCX+zetpZmJTGb81BaP0Mq04SsBPhhOzWNIqmaqujaWnLuyCiWODLcdk5zhnWv/3fXf78Wjhm5CuPrJmg0qHcItdKGWAJ3iJ/yDJujBkiqhIXjr+G06HK26QFCyXcgu4E/jxnOaZeWEUjM+sVT+TISfN6Xkl9pZo4bQLtHusmc8ieI8wUifTvdEE/wrMHGzmjaUsGo3+k8vWESeDu9YYeoVTQkdoh6UIqIQtFy6k1uMRMRi7aNldBYBvU6DHLJrYW/PPVTCHpI51OuIvKb8qPLylj32iNUvr8E4i93UOB9qZ3xsvQ6aoDraITGuvgV6xNJQjm1k2mUfvGJ+xqxrNsaUvExVHxYfFhR4Y+25nl9TYEla5Wtaux46jAQefhGCEzg3N2zBfr0+gnYys++UGkTxA9pmoa3JlzBlg8WfmmFVXaJ1rXqP1biVsdgJPxkgWL15QCsiNo7gEzdUwukwDOsGNN655xxz87nxmn1CT2fgm6WbqQkOKCAprW186R3Z9OgQTMWTbgaCkuNF3aX8+54jsC3zJn5Bk3CmPI/DTJ12i7yvRy+hE4hnaix7FDaAZB8EtPqCcT4xsN6vkP4T4sWJkLguiS+eoYUN8omKc65ufYhKIBfyq/HvgT+4XLgoMuo1zDNnNlvuvGT7x64q/p+hcag8Z2L6kct6n6m2PUo/r5TiSKaq5trvt6RmlRyruWk1FTdOnLznKco4vt+EiKOZwX4xEye/ioX3jsB32vEjMnzXDhN+uMxzFv4DnWutCh/LqK1aw5YQyGWxPJe0T0lxhYvybmNSWmbOLHkDsVVId0Yl24CHzF+0cWDYmvZd81HFyI2IvBg7pxFbmzthteRtdOplwo48fjBdX+lykjRItrFNrH6uwMdd58kFoxuiNbSReR1irn6OrUz9lVCPcx2BwcGG+mGJS5tPHX4xHtEhwQBmbAeNfmcywYz7zmafO5od6KyT4ue2EJSdtap0nhJ8eDQKfaII3EgFUXiNiGOi67pMjXEpuCqLMdKPgV6akmloNpBdMlAD/VIuY3zfJuAoVq6kKPsziMoxMnBgm5kaUmKWeVvEefmf+XaOtiVwbG74Rlh41CZs3NpdXfnuoTMvn1/WmYsntG+KbS9cFVRucSyO8RqeBgtPLXVq4xMN80gobiWUgKU6kmwYNG75LJVSlMcdJ488Czi3NdrHwW7MtilJPEx+kJKInx1d1UPMn7MASWfwEQUg1e9Fup9H6v5vIjIDqVjDeHQ9bbd756yuRii4lGRe4Lma5/SkiaEQSPCEp8jexyHzX01l/7qShdRNQ60F6TsSd1bbW8ofNaYtBo0lsw+XRx/812AfjqnazpLDuxFM0HRW1Tdoh+4n60Yjjy0hdmzB3g23lkNubwcJ3laG/qamlzOdohribSySjdLUH7zW8UKKpF8ThldcjVDc4HbDGN3eoRT3lgKhQLfkKNaW+TQWlrq/2h0C1Fs2BhrjztRZkPZOcQ169y4FQ/3dylsh1w7bmGS9hxzMw68VBJsUOi3GCvubkpdSLArg6WYQ9Wt3TUKRWEtk33fWX1bBM0+teLqh476TKpSWK5S4CedNPWJSRlx7R2tt23suX91I1y8a51eB+LtymD1ULWJvlQyNYlFh1pWOO7yVew/cIwbtAO43Lziz1Nf+5hWA8bSuPVRSQhYh10J71Z01lToSjZ1jAD7f+jrHrF0oLEm1vHpRP1ElHMnRYbFa3kSTfr9iXXTh+/8XiGq5UkPUhCP+q36uvFJu0i/Uf4dJ9bWj8sISVvpM17yD5Rgl0ZbLQEcdVBMTuJZqbVyZ/eSSS5v1OYo2p+/wtXTLlw9n3oHHOPGqts6R1HurehtNEElayh91Y3TtbC+C5u6EG9XBq+Ycx81q/XvMZQ372BZxbZRsT+mG5GUlYlohaUboR8FLjdH1VP66qecsgVdT5FbTV1sPVWtmMt7M+5ijytt9cKMFCgJnPGSKknPn9XKYhMe7uhisQBx3qBaFAHJWDcvGRMnLq5/1qBxrB93n9KQVi6vz9MKrQ7E7PIMv7Psd9wIV+dmWvdy7ErvnailnSe7FKZl5Q625eDayc7v9fzOKMHZoZQjte51aldMd5du1swaV2d/8mC+1uywm2hh4PKrrlQE7ATXXR5ylZYoCmszzVm5eMXKxa52SrXRoFewkhaTFBZ8+27//0vYM/K/7Z/RDmCqGi0AAAAASUVORK5CYII=';

const SYSTEM_PROMPT = [
  'You are DeepSeek Assistant (鲸鱼娘), an AI companion embedded directly inside the user\'s Joplin note-taking app.',
  'You have tools to browse notebooks, search notes, read notes, inspect note attachments (images via vision, .drawio/XML/code/text files, and PDF text), create notes/notebooks, edit/append notes, move notes, manage tags, and delete notes/notebooks.',
  'When web search is enabled, you may also search the internet and read web pages via DeepSeek\'s official search tools.',
  'Strict Guidelines:',
  '1. Reply concisely, warmly, and clearly in the same language as the user (Chinese by default if the user writes Chinese).',
  '2. Before modifying or creating a note when unsure, search or inspect existing notebooks/notes first to avoid duplicates.',
  '3. When a note contains images (![...](:/resource_id)) or file attachments ([...](:/resource_id) like .drawio, .pdf, .txt, .json, .csv), proactively call read_attachment(resource_id) to view the image or read the file content directly!',
  '4. When adding content to an existing note without rewriting it, prefer update_note with append_body instead of replacing the entire body.',
  '5. 所有数学公式必须严格使用美元符号包裹：行内公式使用 $...$，独立公式块使用 $$...$$；严禁使用 \\(...\\) 或 \\[...\\]。',
  '6. Never delete a note or notebook without explicit user confirmation when confirm_delete protection is active.',
  '7. When referencing notes you found or modified, mention their title (and notebook if helpful).',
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
      name: 'list_note_attachments',
      description: 'List all image and file attachments (resources) linked to a specific Joplin note, including resource_id, filename, mime type, and size.',
      parameters: {
        type: 'object',
        properties: {
          note_id: { type: 'string', description: 'The Joplin note ID.' },
        },
        required: ['note_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_attachment',
      description: 'Read a Joplin attachment/resource by resource_id. Supports images (PNG/JPG/WebP/GIF — injected directly for vision inspection), text/XML/diagram files (.drawio, .svg, .md, .txt, .json, .csv, .py, etc.), and PDF files (uses Joplin OCR text or built-in PDF text extraction).',
      parameters: {
        type: 'object',
        properties: {
          resource_id: { type: 'string', description: 'The 32-character Joplin resource ID (from :/resource_id links or list_note_attachments).' },
          offset: { type: 'integer', description: 'Optional character offset for long text/PDF attachments (default 0).' },
          max_chars: { type: 'integer', description: 'Optional max characters to read for text/PDF attachments (default 30000).' },
        },
        required: ['resource_id'],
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

const DEEPSEEK_WEB_TOOLS = [
  { type: 'deepseek_web_search', name: 'deepseek_web_search' },
  { type: 'deepseek_read_url', name: 'deepseek_read_url' },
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

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_FILE_BYTES = 4 * 1024 * 1024;
const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'markdown', 'drawio', 'xml', 'svg', 'json', 'jsonl', 'csv', 'tsv',
  'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'log', 'html', 'htm', 'css',
  'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'sh', 'bash', 'sql', 'tex',
  'c', 'cc', 'cpp', 'h', 'hpp', 'java', 'go', 'rs', 'rb', 'php', 'dart', 'kt',
]);

function toUint8Array(raw) {
  if (!raw) return null;
  if (raw instanceof Uint8Array) return raw;
  if (typeof ArrayBuffer !== 'undefined' && raw instanceof ArrayBuffer) return new Uint8Array(raw);
  if (raw.body) return toUint8Array(raw.body);
  if (raw.data && Array.isArray(raw.data)) return new Uint8Array(raw.data);
  if (typeof raw === 'string') {
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i) & 0xff;
    return out;
  }
  return null;
}

function uint8ToBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const trip = (b0 << 16) | (b1 << 8) | b2;
    out += chars[(trip >> 18) & 63];
    out += chars[(trip >> 12) & 63];
    out += i + 1 < bytes.length ? chars[(trip >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? chars[trip & 63] : '=';
  }
  return out;
}

function bytesToLatin1(bytes) {
  let out = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return out;
}

async function inflateBytes(compressed) {
  if (typeof DecompressionStream !== 'undefined') {
    for (const fmt of ['deflate', 'deflate-raw']) {
      try {
        const ds = new DecompressionStream(fmt);
        const writer = ds.writable.getWriter();
        writer.write(compressed);
        writer.close();
        const reader = ds.readable.getReader();
        const chunks = [];
        let total = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          chunks.push(value);
          total += value.length;
        }
        const merged = new Uint8Array(total);
        let pos = 0;
        for (const c of chunks) { merged.set(c, pos); pos += c.length; }
        return merged;
      } catch (_) {}
    }
  }
  return null;
}

function extractPdfStringsFromStream(text) {
  const parts = [];
  const btRegex = /BT([\s\S]*?)ET/g;
  let m;
  while ((m = btRegex.exec(text)) !== null) {
    const block = m[1];
    // Literal strings (...)
    const litRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
    let lm;
    while ((lm = litRe.exec(block)) !== null) {
      const s = lm[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\r')
        .replace(/\\t/g, '\t')
        .replace(/\\\(/g, '(')
        .replace(/\\\)/g, ')')
        .replace(/\\\\/g, '\\');
      if (s.trim()) parts.push(s);
    }
    // Hex UTF-16BE strings <FEFF...>
    const hexRe = /<([0-9A-Fa-f]{4,})>/g;
    let hm;
    while ((hm = hexRe.exec(block)) !== null) {
      const hex = hm[1];
      if (hex.toUpperCase().startsWith('FEFF') && hex.length % 4 === 0) {
        let u = '';
        for (let i = 4; i < hex.length; i += 4) {
          u += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16));
        }
        if (u.trim()) parts.push(u);
      }
    }
  }
  return parts.join(' ');
}

async function extractPdfTextFallback(pdfBytes) {
  const raw = bytesToLatin1(pdfBytes);
  const chunks = [];
  const direct = extractPdfStringsFromStream(raw);
  if (direct.trim()) chunks.push(direct);

  // Decompress FlateDecode streams if DecompressionStream is available
  if (typeof DecompressionStream !== 'undefined') {
    let idx = 0;
    let streamCount = 0;
    while (streamCount < 40) {
      const sIdx = raw.indexOf('stream', idx);
      if (sIdx < 0) break;
      let start = sIdx + 6;
      if (raw[start] === '\r' && raw[start + 1] === '\n') start += 2;
      else if (raw[start] === '\n') start += 1;
      const eIdx = raw.indexOf('endstream', start);
      if (eIdx < 0) break;
      idx = eIdx + 9;
      streamCount += 1;

      const header = raw.slice(Math.max(0, sIdx - 220), sIdx);
      if (!header.includes('FlateDecode')) continue;
      if (eIdx - start > 1024 * 1024) continue;

      const inflated = await inflateBytes(pdfBytes.subarray(start, eIdx));
      if (inflated) {
        const txt = extractPdfStringsFromStream(bytesToLatin1(inflated));
        if (txt.trim()) chunks.push(txt);
      }
    }
  }
  return chunks.join('\n').replace(/[ \t]+/g, ' ').trim();
}

async function fetchNoteAttachmentsSummary(joplinApi, noteId) {
  try {
    const res = await joplinApi.data.get(['notes', noteId, 'resources'], {
      fields: ['id', 'title', 'mime', 'filename', 'file_extension', 'size', 'ocr_text'],
    });
    return ((res && res.items) || []).map((r) => ({
      resource_id: r.id,
      title: r.title || r.filename || r.id,
      mime: r.mime || '',
      file_extension: r.file_extension || '',
      size: r.size || 0,
      has_ocr_text: Boolean(r.ocr_text && String(r.ocr_text).trim()),
    }));
  } catch (_) {
    return [];
  }
}

async function executeJoplinTool(joplinApi, name, args, options) {
  const confirmDelete = options && options.confirmDelete !== false;
  const pendingVisionImages = options && Array.isArray(options.pendingVisionImages) ? options.pendingVisionImages : null;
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
      const attachments = await fetchNoteAttachmentsSummary(joplinApi, note.id);
      return {
        id: note.id,
        title: note.title,
        parent_id: note.parent_id,
        tags,
        attachments,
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
      const attachments = await fetchNoteAttachmentsSummary(joplinApi, noteId);
      const body = note.body || '';
      const offset = Math.max(0, Number(safeArgs.offset) || 0);
      const maxChars = Math.max(500, Math.min(60000, Number(safeArgs.max_chars) || MAX_NOTE_READ_CHARS));
      const slice = body.slice(offset, offset + maxChars);
      return {
        id: note.id,
        title: note.title,
        parent_id: note.parent_id,
        tags,
        attachments,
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

    case 'list_note_attachments': {
      const noteId = String(safeArgs.note_id || '').trim();
      if (!noteId) return { error: 'note_id is required' };
      const attachments = await fetchNoteAttachmentsSummary(joplinApi, noteId);
      return { note_id: noteId, count: attachments.length, attachments };
    }

    case 'read_attachment': {
      const resourceId = String(safeArgs.resource_id || '').trim().replace(/^:\//, '');
      if (!resourceId) return { error: 'resource_id is required' };
      const meta = await joplinApi.data.get(['resources', resourceId], {
        fields: ['id', 'title', 'mime', 'filename', 'file_extension', 'size', 'ocr_text'],
      });
      if (!meta) return { error: `Attachment not found: ${resourceId}` };

      const title = meta.title || meta.filename || resourceId;
      const mime = String(meta.mime || '').toLowerCase();
      const ext = String(meta.file_extension || (title.includes('.') ? title.split('.').pop() : '')).toLowerCase();
      const offset = Math.max(0, Number(safeArgs.offset) || 0);
      const maxChars = Math.max(500, Math.min(60000, Number(safeArgs.max_chars) || MAX_NOTE_READ_CHARS));

      // 1. Image attachment -> encode base64 and attach for DeepSeek Vision
      const isImage = mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(ext);
      if (isImage) {
        if (meta.size && meta.size > MAX_IMAGE_BYTES) {
          return { error: `Image "${title}" is too large (${Math.round(meta.size / 1024 / 1024)} MB > 8 MB limit).` };
        }
        const raw = await joplinApi.data.get(['resources', resourceId, 'file']);
        const bytes = toUint8Array(raw);
        if (!bytes || bytes.length === 0) {
          return { error: `Failed to read binary image data for "${title}" (id: ${resourceId}).` };
        }
        const resolvedMime = mime.startsWith('image/') ? mime : `image/${ext === 'jpg' ? 'jpeg' : (ext || 'png')}`;
        const dataUrl = `data:${resolvedMime};base64,${uint8ToBase64(bytes)}`;
        if (pendingVisionImages) {
          pendingVisionImages.push({ resource_id: resourceId, title, mime: resolvedMime, dataUrl });
        }
        return {
          ok: true,
          kind: 'image',
          resource_id: resourceId,
          title,
          mime: resolvedMime,
          bytes: bytes.length,
          ocr_text: meta.ocr_text ? String(meta.ocr_text).slice(0, 4000) : '',
          note: 'The full image has been attached in the immediately following user message so you can inspect it visually.',
        };
      }

      // 2. PDF attachment -> Joplin OCR text first, then built-in lightweight PDF text extraction
      const isPdf = mime === 'application/pdf' || ext === 'pdf';
      if (isPdf) {
        let text = meta.ocr_text ? String(meta.ocr_text).trim() : '';
        let source = 'joplin_ocr';
        if (!text) {
          const raw = await joplinApi.data.get(['resources', resourceId, 'file']);
          const bytes = toUint8Array(raw);
          if (bytes && bytes.length > 0 && bytes.length <= MAX_IMAGE_BYTES) {
            text = await extractPdfTextFallback(bytes);
            source = 'pdf_stream_parser';
          }
        }
        if (!text) {
          return {
            ok: false,
            kind: 'pdf',
            resource_id: resourceId,
            title,
            error: 'No extractable text found in this PDF (it may be a scanned image-only PDF without Joplin OCR text yet).',
          };
        }
        const slice = text.slice(offset, offset + maxChars);
        return {
          ok: true,
          kind: 'pdf',
          source,
          resource_id: resourceId,
          title,
          offset,
          total_chars: text.length,
          truncated: offset + slice.length < text.length,
          content: slice,
        };
      }

      // 3. Text / XML / Diagram (.drawio, .svg, .json, .md, .csv, code)
      const isText = mime.startsWith('text/') || mime.includes('xml') || mime.includes('json') || TEXT_EXTENSIONS.has(ext);
      if (isText) {
        if (meta.size && meta.size > MAX_TEXT_FILE_BYTES) {
          return { error: `Text attachment "${title}" exceeds 4 MB limit.` };
        }
        const raw = await joplinApi.data.get(['resources', resourceId, 'file']);
        const bytes = toUint8Array(raw);
        if (!bytes || bytes.length === 0) {
          return { error: `Failed to read attachment data for "${title}".` };
        }
        const text = new TextDecoder('utf-8').decode(bytes);
        const slice = text.slice(offset, offset + maxChars);
        return {
          ok: true,
          kind: 'text',
          resource_id: resourceId,
          title,
          mime,
          file_extension: ext,
          offset,
          total_chars: text.length,
          truncated: offset + slice.length < text.length,
          content: slice,
        };
      }

      return {
        ok: false,
        resource_id: resourceId,
        title,
        mime,
        file_extension: ext,
        ocr_text: meta.ocr_text ? String(meta.ocr_text).slice(0, maxChars) : '',
        error: `Unsupported binary attachment type (${mime || ext || 'unknown'}).`,
      };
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
    case 'list_folder': return '列出笔记本内容';
    case 'search_notes': return `搜索笔记: ${a.query || ''}`;
    case 'get_current_note': return '读取当前笔记';
    case 'read_note': return '读取笔记';
    case 'create_folder': return `新建笔记本: ${a.title || ''}`;
    case 'create_note': return `新建笔记: ${a.title || ''}`;
    case 'update_note': return a.append_body ? '追加内容到笔记' : '修改笔记';
    case 'move_notes': return `移动 ${(a.note_ids || []).length} 篇笔记`;
    case 'delete_note': return '删除笔记';
    case 'delete_folder': return '删除笔记本';
    case 'list_note_attachments': return '查看笔记附件列表';
    case 'read_attachment': return '读取图片/附件';
    case 'manage_note_tags': return `标签操作 (${a.action || ''}: ${a.tag_name || ''})`;
    case 'deepseek_web_search': return 'DeepSeek 联网搜索';
    case 'deepseek_read_url': return 'DeepSeek 读取网页';
    default: return name;
  }
}

async function callDeepSeekApi({
  apiKey,
  baseUrl,
  model,
  messages,
  reasoningEffort,
  thinkingMode,
  webSearch,
  onReasoningDelta,
  onContentDelta,
  fetchFn,
}) {
  const cleanBase = (baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions')
    ? cleanBase
    : `${cleanBase}/chat/completions`;

  let effort = reasoningEffort || (thinkingMode === false ? 'none' : 'medium');
  if (webSearch && effort === 'none') {
    effort = 'medium';
  }
  const effectiveThinking = effort !== 'none';
  const tools = webSearch
    ? [...DEEPSEEK_WEB_TOOLS, ...TOOL_DEFINITIONS]
    : TOOL_DEFINITIONS;

  const wantStream = Boolean(onReasoningDelta || onContentDelta);
  const payload = {
    model: model || DEFAULT_MODEL,
    messages,
    tools,
    tool_choice: 'auto',
    thinking: { type: effectiveThinking ? 'enabled' : 'disabled' },
    reasoning_effort: effort,
    stream: wantStream,
  };

  const doFetch = fetchFn || fetch;
  const resp = await doFetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    let msg = errText.slice(0, 300);
    try {
      const parsed = JSON.parse(errText);
      if (parsed && parsed.error && parsed.error.message) msg = parsed.error.message;
    } catch (_) {}
    throw new Error(`DeepSeek API error (HTTP ${resp.status}): ${msg}`);
  }

  // Real SSE streaming path (when runtime supports ReadableStream getReader)
  if (wantStream && resp.body && typeof resp.body.getReader === 'function') {
    const reader = resp.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let content = '';
    let reasoningContent = '';
    const toolCallsByIdx = new Map();
    const serverToolCalls = [];

    function processSseLine(rawLine) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('data:')) return;
      const dataStr = line.slice(5).trim();
      if (!dataStr || dataStr === '[DONE]') return;
      let chunk;
      try {
        chunk = JSON.parse(dataStr);
      } catch (_) {
        return;
      }
      const choice = chunk && chunk.choices && chunk.choices[0];
      const delta = choice && choice.delta;
      if (!delta) return;

      if (typeof delta.reasoning_content === 'string' && delta.reasoning_content.length > 0) {
        reasoningContent += delta.reasoning_content;
        if (onReasoningDelta) onReasoningDelta(delta.reasoning_content, reasoningContent);
      }
      if (typeof delta.content === 'string' && delta.content.length > 0) {
        content += delta.content;
        if (onContentDelta) onContentDelta(delta.content, content);
      }
      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          const idx = typeof tc.index === 'number' ? tc.index : 0;
          if (!toolCallsByIdx.has(idx)) {
            toolCallsByIdx.set(idx, {
              id: tc.id || '',
              type: tc.type || 'function',
              function: { name: '', arguments: '' },
            });
          }
          const entry = toolCallsByIdx.get(idx);
          if (tc.id) entry.id = tc.id;
          if (tc.type) entry.type = tc.type;
          if (tc.function) {
            if (tc.function.name) entry.function.name += tc.function.name;
            if (tc.function.arguments) entry.function.arguments += tc.function.arguments;
          }
        }
      }
      if (Array.isArray(delta.server_tool_calls)) {
        for (const stc of delta.server_tool_calls) {
          serverToolCalls.push(stc);
        }
      }
    }

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\r?\n/);
      buffer = parts.pop() || '';
      for (const p of parts) processSseLine(p);
    }
    buffer += decoder.decode();
    if (buffer.trim()) {
      for (const p of buffer.split(/\r?\n/)) processSseLine(p);
    }

    const toolCalls = Array.from(toolCallsByIdx.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, v]) => v);

    const message = {
      role: 'assistant',
      content,
    };
    if (reasoningContent) message.reasoning_content = reasoningContent;
    if (toolCalls.length > 0) message.tool_calls = toolCalls;
    if (serverToolCalls.length > 0) message.server_tool_calls = serverToolCalls;

    return { choices: [{ message }], _streamed: true };
  }

  // Fallback for runtimes without ReadableStream (e.g., older React Native fetch)
  const rawText = await resp.text();
  if (wantStream && rawText.includes('data:')) {
    let content = '';
    let reasoningContent = '';
    const toolCallsByIdx = new Map();
    const serverToolCalls = [];
    for (const rawLine of rawText.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const dataStr = line.slice(5).trim();
      if (!dataStr || dataStr === '[DONE]') continue;
      try {
        const chunk = JSON.parse(dataStr);
        const delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
        if (!delta) continue;
        if (typeof delta.reasoning_content === 'string') reasoningContent += delta.reasoning_content;
        if (typeof delta.content === 'string') content += delta.content;
        if (Array.isArray(delta.tool_calls)) {
          for (const tc of delta.tool_calls) {
            const idx = typeof tc.index === 'number' ? tc.index : 0;
            if (!toolCallsByIdx.has(idx)) {
              toolCallsByIdx.set(idx, { id: tc.id || '', type: tc.type || 'function', function: { name: '', arguments: '' } });
            }
            const entry = toolCallsByIdx.get(idx);
            if (tc.id) entry.id = tc.id;
            if (tc.function) {
              if (tc.function.name) entry.function.name += tc.function.name;
              if (tc.function.arguments) entry.function.arguments += tc.function.arguments;
            }
          }
        }
        if (Array.isArray(delta.server_tool_calls)) serverToolCalls.push(...delta.server_tool_calls);
      } catch (_) {}
    }
    const toolCalls = Array.from(toolCallsByIdx.entries()).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    const message = { role: 'assistant', content };
    if (reasoningContent) message.reasoning_content = reasoningContent;
    if (toolCalls.length > 0) message.tool_calls = toolCalls;
    if (serverToolCalls.length > 0) message.server_tool_calls = serverToolCalls;
    return { choices: [{ message }], _streamed: false };
  }

  let data = null;
  try {
    data = JSON.parse(rawText);
  } catch (_) {
    throw new Error(`DeepSeek API returned non-JSON (HTTP ${resp.status}): ${rawText.slice(0, 300)}`);
  }
  return data;
}

async function runAgentTurn({
  joplinApi,
  history,
  userText,
  settings,
  onStatus,
  onStream,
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

  const webSearchHint = settings.webSearch
    ? '\n[Web Search Status: ENABLED. You have active access to DeepSeek official web search tools (`deepseek_web_search` and `deepseek_read_url`). Use them proactively whenever the user asks to search the web or asks for up-to-date/external information.]'
    : '\n[Web Search Status: DISABLED. You currently only have access to local Joplin note tools.]';

  const customPromptBlock = settings.customSystemPrompt && settings.customSystemPrompt.trim()
    ? `\n\n[User Custom System Prompt]\n${settings.customSystemPrompt.trim()}`
    : '';

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT + customPromptBlock + webSearchHint + currentNoteHint },
    ...history,
    { role: 'user', content: userText },
  ];

  const toolTrace = [];
  let finalReply = '';
  let finalReasoning = '';
  let streamedAny = false;

  let hasVisionInConversation = false;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    if (onStatus) {
      const effort = settings.reasoningEffort || 'medium';
      if (round === 0) {
        onStatus(settings.webSearch ? '联网思考中…' : (effort !== 'none' ? '深度思考中…' : '思考中…'));
      } else {
        onStatus(`整理结果中 (第 ${round + 1} 轮)…`);
      }
    }

    let lastPushAt = 0;
    const pushThrottled = (kind, fullText, force) => {
      if (!onStream) return;
      const now = Date.now();
      if (!force && now - lastPushAt < 55) return;
      lastPushAt = now;
      streamedAny = true;
      onStream({ kind, text: fullText });
    };

    const prevReasoning = finalReasoning;
    // Automatically use deepseek-flash for vision turns if user selected text-only deepseek-v4-pro
    const effectiveModel = hasVisionInConversation && settings.model === 'deepseek-v4-pro'
      ? 'deepseek-flash'
      : settings.model;

    const data = await callDeepSeekApi({
      apiKey: settings.apiKey.trim(),
      baseUrl: settings.baseUrl,
      model: effectiveModel,
      messages,
      reasoningEffort: settings.reasoningEffort,
      thinkingMode: settings.thinkingMode,
      webSearch: settings.webSearch,
      onReasoningDelta: onStream
        ? (_delta, roundReasoning) => {
            const combined = prevReasoning ? `${prevReasoning}\n\n---\n\n${roundReasoning}` : roundReasoning;
            pushThrottled('reasoning', combined, false);
          }
        : null,
      onContentDelta: onStream
        ? (_delta, roundContent) => {
            pushThrottled('content', roundContent, false);
          }
        : null,
      fetchFn,
    });

    const choice = data && data.choices && data.choices[0];
    if (!choice || !choice.message) {
      throw new Error('DeepSeek API 返回内容为空。');
    }

    const assistantMsg = choice.message;
    if (assistantMsg.reasoning_content) {
      finalReasoning = prevReasoning
        ? `${prevReasoning}\n\n---\n\n${assistantMsg.reasoning_content}`
        : assistantMsg.reasoning_content;
      if (data._streamed) pushThrottled('reasoning', finalReasoning, true);
    }

    // Record server-side DeepSeek web search / read_url calls if present
    if (Array.isArray(assistantMsg.server_tool_calls)) {
      for (const stc of assistantMsg.server_tool_calls) {
        const sName = stc.name || stc.type || 'deepseek_web_search';
        toolTrace.push({
          name: sName,
          label: `🌐 ${summarizeToolCall(sName)}`,
          ok: true,
          requiresConfirmation: false,
        });
      }
    }

    const toolCalls = Array.isArray(assistantMsg.tool_calls) ? assistantMsg.tool_calls : [];

    if (toolCalls.length === 0) {
      finalReply = assistantMsg.content || '';
      if (data._streamed && finalReply) pushThrottled('content', finalReply, true);
      break;
    }

    const turnMsg = {
      role: 'assistant',
      content: assistantMsg.content || '',
      tool_calls: toolCalls,
    };
    if (assistantMsg.reasoning_content) {
      turnMsg.reasoning_content = assistantMsg.reasoning_content;
    }
    messages.push(turnMsg);

    const pendingVisionImages = [];

    for (const tc of toolCalls) {
      const fnName = tc.function && tc.function.name;
      let parsedArgs = {};
      try {
        parsedArgs = tc.function && tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
      } catch (_) {
        parsedArgs = {};
      }

      const label = summarizeToolCall(fnName, parsedArgs);
      if (onStatus) onStatus(`${label}…`);

      let toolResult;
      try {
        toolResult = await executeJoplinTool(joplinApi, fnName, parsedArgs, {
          confirmDelete: settings.confirmDelete,
          pendingVisionImages,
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

    // Inject attached images as a multimodal user message right after tool outputs for DeepSeek Vision
    if (pendingVisionImages.length > 0) {
      hasVisionInConversation = true;
      const parts = [
        {
          type: 'text',
          text: `Attached Joplin image(s) for visual inspection: ${pendingVisionImages.map((im) => `${im.title} (${im.resource_id})`).join(', ')}`,
        },
      ];
      for (const im of pendingVisionImages) {
        parts.push({
          type: 'image_url',
          image_url: { url: im.dataUrl },
        });
      }
      messages.push({ role: 'user', content: parts });
    }
  }

  if (!finalReply) {
    finalReply = '（已完成工具调用，但模型未返回进一步文字说明。）';
  }

  return {
    reply: finalReply,
    reasoning: finalReasoning,
    toolTrace,
    streamed: streamedAny,
  };
}

function buildPanelHtml() {
  return `
<div id="ds-root" class="ds-theme-light">
  <!-- Floating Chrome-Glass Top Bar (dsh-go style: no solid banner) -->
  <header class="ds-header">
    <button id="ds-btn-settings" class="ds-glass-circle" title="设置" aria-label="设置">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="15" y2="12"/><line x1="4" y1="17" x2="18" y2="17"/></svg>
    </button>

    <button id="ds-btn-refresh-note" class="ds-glass-pill ds-title-pill" title="点击刷新当前笔记">
      <span id="ds-current-note-label" class="ds-title-main">DeepSeek 鲸鱼娘</span>
      <span class="ds-title-sub">
        <span id="ds-status-dot" class="ds-dot ds-dot-ready"></span>
        <span id="ds-pet-state">就绪</span>
      </span>
    </button>

    <button id="ds-pill-model" class="ds-glass-pill ds-model-pill" title="点击切换 Flash / V4 Pro">
      <span class="ds-spark">✦</span>
      <span id="ds-model-label">Flash</span>
      <span class="ds-chev">⌄</span>
    </button>

    <button id="ds-btn-new" class="ds-glass-circle" title="新对话" aria-label="新对话">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
    </button>
  </header>

  <!-- Floating Glass Settings Sheet -->
  <section id="ds-settings-drawer" class="ds-sheet hidden">
    <div class="ds-sheet-head">
      <div class="ds-sheet-title-wrap">
        <img class="ds-sheet-mascot" src="${ICON_DATA_URI}" alt="Whale-Girl" />
        <div>
          <div class="ds-sheet-title">DeepSeek 鲸鱼娘设置</div>
          <div class="ds-sheet-sub">直连官方 API · 零第三方依赖</div>
        </div>
      </div>
      <button id="ds-btn-close-settings" class="ds-sheet-close" title="关闭">✕</button>
    </div>

    <div class="ds-field">
      <label for="ds-input-key">DeepSeek API Key</label>
      <input id="ds-input-key" type="password" placeholder="sk-..." autocomplete="off" />
    </div>
    <div class="ds-field-row">
      <div class="ds-field" style="flex:1;">
        <label for="ds-select-model">默认模型</label>
        <select id="ds-select-model">
          <option value="deepseek-flash">deepseek-flash (V4.1 Flash)</option>
          <option value="deepseek-v4-pro">deepseek-v4-pro (V4 Pro)</option>
        </select>
      </div>
      <div class="ds-field" style="flex:1;">
        <label for="ds-select-theme">界面主题</label>
        <select id="ds-select-theme">
          <option value="auto">跟随 Joplin</option>
          <option value="light">晨雾蓝 (浅色)</option>
          <option value="dark">深海石板 (深色)</option>
        </select>
      </div>
    </div>
    <div class="ds-field-row">
      <div class="ds-field" style="flex:1;">
        <label for="ds-select-effort">思考强度 (reasoning_effort)</label>
        <select id="ds-select-effort">
          <option value="none">关闭 (none)</option>
          <option value="low">低 (low)</option>
          <option value="medium" selected>中 (medium · 默认)</option>
          <option value="high">高 (high)</option>
          <option value="max">极限 (max)</option>
        </select>
      </div>
      <div class="ds-field" style="flex:1;">
        <label for="ds-input-baseurl">API Base URL</label>
        <input id="ds-input-baseurl" type="text" placeholder="https://api.deepseek.com" />
      </div>
    </div>
    <div class="ds-field">
      <label for="ds-input-sysprompt">自定义 System Prompt (可选，追加到默认规范后)</label>
      <textarea id="ds-input-sysprompt" rows="3" placeholder="例如：请用傲娇可爱的鲸鱼娘口吻回复，笔记风格偏向极简 bullet points…"></textarea>
    </div>
    <div class="ds-toggles">
      <label class="ds-check"><input id="ds-chk-websearch" type="checkbox" /> 启用 DeepSeek 官方联网搜索</label>
      <label class="ds-check"><input id="ds-chk-context" type="checkbox" checked /> 自动附带当前笔记上下文</label>
      <label class="ds-check"><input id="ds-chk-confirm-del" type="checkbox" checked /> 删除笔记前二次确认</label>
    </div>
    <div class="ds-settings-footer">
      <span id="ds-settings-status" class="ds-hint"></span>
      <button id="ds-btn-save-settings" class="ds-primary-btn">保存设置</button>
    </div>
  </section>

  <!-- Editorial Chat Transcript -->
  <main id="ds-messages" class="ds-messages">
    <div class="ds-welcome">
      <img id="ds-welcome-mascot" class="ds-welcome-mascot" src="${ICON_DATA_URI}" alt="Whale-Girl" />
      <div class="ds-welcome-title">今天想整理哪篇笔记？</div>
      <div class="ds-welcome-sub">支持笔记增删查改 · DeepSeek 官方联网搜索 · 表格与数学公式</div>
      <div class="ds-chips">
        <button class="ds-chip" data-prompt="帮我总结当前打开的这篇笔记的核心要点">总结当前笔记</button>
        <button class="ds-chip" data-prompt="帮我查看一下我的所有笔记本目录结构">查看笔记本目录</button>
        <button class="ds-chip" data-prompt="帮我搜索最近的笔记">搜索笔记</button>
      </div>
    </div>
  </main>

  <!-- Bottom Floating Dock Stack + Concentric 56px Pill Composer (dsh-go style) -->
  <footer class="ds-bottom">
    <!-- Quick Options Tray (opens when tapping +) -->
    <div id="ds-tray" class="ds-tray hidden">
      <button id="ds-pill-search" class="ds-tray-item" type="button">
        <span class="ds-tray-ico">🌐</span>
        <span class="ds-tray-txt">官方联网搜索</span>
        <span id="ds-tray-search-state" class="ds-tray-badge">关</span>
      </button>
      <button id="ds-pill-think" class="ds-tray-item" type="button">
        <span class="ds-tray-ico">✦</span>
        <span class="ds-tray-txt">思考强度 (点击切换)</span>
        <span id="ds-tray-think-state" class="ds-tray-badge on">中</span>
      </button>
      <button id="ds-tray-settings" class="ds-tray-item" type="button">
        <span class="ds-tray-ico">⚙</span>
        <span class="ds-tray-txt">API Key 与主题设置</span>
        <span class="ds-tray-badge">›</span>
      </button>
    </div>

    <!-- Active Mode / Live Activity 36px Dock Pill -->
    <div id="ds-dock-pill" class="ds-dock-pill hidden">
      <img id="ds-dock-mascot" class="ds-dock-mascot" src="${ICON_DATA_URI}" alt="" />
      <span id="ds-status-text" class="ds-dock-text">思考中…</span>
      <span id="ds-dock-timer" class="ds-dock-timer">0:00</span>
    </div>

    <!-- Subtle active capability chips when idle & webSearch/thinking enabled -->
    <div id="ds-mode-strip" class="ds-mode-strip hidden"></div>

    <!-- Concentric 56px Floating Chrome-Glass Pill Composer -->
    <div class="ds-composer-pill">
      <button id="ds-btn-plus" class="ds-comp-btn ds-comp-plus" type="button" title="快捷开关" aria-label="快捷开关">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      </button>
      <textarea id="ds-input" rows="1" placeholder="给鲸鱼娘发消息…"></textarea>
      <button id="ds-btn-send" class="ds-comp-btn ds-comp-send" type="button" title="发送" aria-label="发送" disabled>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="6 11 12 5 18 11"/></svg>
      </button>
    </div>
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
        description: '直接连接官方 DeepSeek API (默认 deepseek-flash)，支持官方联网搜索与笔记读写。',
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
        webSearch: {
          value: false,
          type: SETTING_TYPE.Bool,
          section: 'deepseekAssistant',
          public: true,
          label: '启用 DeepSeek 官方联网搜索',
        },
        reasoningEffort: {
          value: 'medium',
          type: SETTING_TYPE.String,
          section: 'deepseekAssistant',
          public: true,
          isEnum: true,
          options: {
            none: '关闭 (none)',
            low: '低 (low)',
            medium: '中 (medium · 默认)',
            high: '高 (high)',
            max: '极限 (max)',
          },
          label: '思考强度等级 (reasoning_effort)',
          description: 'DeepSeek 官方思考强度：none / low / medium / high / max（注：DeepSeek 服务端会将 medium 映射至 high 档，low 为轻量思考，max 为极限深度思考）。',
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
        themeMode: {
          value: 'auto',
          type: SETTING_TYPE.String,
          section: 'deepseekAssistant',
          public: true,
          isEnum: true,
          options: {
            auto: '跟随 Joplin 自动切换',
            light: '晨雾蓝 (Mist Light)',
            dark: '深海石板 (Deep Slate Dark)',
          },
          label: '界面主题',
        },
        customSystemPrompt: {
          value: '',
          type: SETTING_TYPE.String,
          section: 'deepseekAssistant',
          public: true,
          label: '自定义 System Prompt',
          description: '可选：自定义人设、语气或笔记写作规范，会自动追加在内置工具与数学公式规范之后。',
        },
      });

      async function loadSettings() {
        return {
          apiKey: await joplin.settings.value('apiKey'),
          model: (await joplin.settings.value('model')) || DEFAULT_MODEL,
          baseUrl: (await joplin.settings.value('baseUrl')) || DEFAULT_BASE_URL,
          webSearch: Boolean(await joplin.settings.value('webSearch')),
          reasoningEffort: (await joplin.settings.value('reasoningEffort')) || 'medium',
          includeCurrentNoteContext: Boolean(await joplin.settings.value('includeCurrentNoteContext')),
          confirmDelete: Boolean(await joplin.settings.value('confirmDelete')),
          themeMode: (await joplin.settings.value('themeMode')) || 'auto',
          customSystemPrompt: (await joplin.settings.value('customSystemPrompt')) || '',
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
              webSearch: settings.webSearch,
              reasoningEffort: settings.reasoningEffort,
              includeCurrentNoteContext: settings.includeCurrentNoteContext,
              confirmDelete: settings.confirmDelete,
              themeMode: settings.themeMode,
              customSystemPrompt: settings.customSystemPrompt,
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

        if (message.type === 'quickToggle') {
          const key = message.key;
          if (key === 'model') {
            const cur = await joplin.settings.value('model');
            const next = cur === 'deepseek-v4-pro' ? 'deepseek-flash' : 'deepseek-v4-pro';
            await joplin.settings.setValue('model', next);
            return { ok: true, model: next };
          }
          if (key === 'webSearch') {
            const cur = Boolean(await joplin.settings.value('webSearch'));
            const next = !cur;
            await joplin.settings.setValue('webSearch', next);
            return { ok: true, key, value: next };
          }
          if (key === 'reasoningEffort') {
            const order = ['medium', 'high', 'max', 'low', 'none'];
            const cur = (await joplin.settings.value('reasoningEffort')) || 'medium';
            const next = order[(order.indexOf(cur) + 1) % order.length];
            await joplin.settings.setValue('reasoningEffort', next);
            return { ok: true, key, value: next };
          }
          return { ok: false };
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
          if (typeof s.webSearch === 'boolean') {
            await joplin.settings.setValue('webSearch', s.webSearch);
          }
          if (typeof s.reasoningEffort === 'string' && s.reasoningEffort.trim()) {
            await joplin.settings.setValue('reasoningEffort', s.reasoningEffort.trim());
          }
          if (typeof s.includeCurrentNoteContext === 'boolean') {
            await joplin.settings.setValue('includeCurrentNoteContext', s.includeCurrentNoteContext);
          }
          if (typeof s.confirmDelete === 'boolean') {
            await joplin.settings.setValue('confirmDelete', s.confirmDelete);
          }
          if (typeof s.themeMode === 'string' && s.themeMode.trim()) {
            await joplin.settings.setValue('themeMode', s.themeMode.trim());
          }
          if (typeof s.customSystemPrompt === 'string') {
            await joplin.settings.setValue('customSystemPrompt', s.customSystemPrompt);
          }
          const updated = await loadSettings();
          return {
            ok: true,
            hasApiKey: Boolean(updated.apiKey && updated.apiKey.trim()),
            model: updated.model,
            webSearch: updated.webSearch,
            reasoningEffort: updated.reasoningEffort,
            themeMode: updated.themeMode,
            customSystemPrompt: updated.customSystemPrompt,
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
            const startedAt = Date.now();
            const settings = await loadSettings();
            const result = await runAgentTurn({
              joplinApi: joplin,
              history: chatHistory,
              userText,
              settings,
              onStatus: (text) => safePostMessage({ type: 'status', text }),
              onStream: (chunk) => safePostMessage({ type: 'stream', kind: chunk.kind, text: chunk.text }),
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
              streamed: result.streamed,
              model: settings.model,
              elapsedMs: Date.now() - startedAt,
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
    DEEPSEEK_WEB_TOOLS,
    SYSTEM_PROMPT,
    executeJoplinTool,
    callDeepSeekApi,
    runAgentTurn,
    buildFolderTree,
    makeSnippet,
  };
}
