import '../popup/styles.css';
import { createNote, createTodo, loadState, saveState, setNotePinned, setNoteStatus, updateNote, updateTodo } from '../shared/storage';
import type { AppState, Note, NoteView, PrimaryTab, TaskView, Theme, Todo } from '../shared/types';
import { ICONS, LOGO_MARK } from './icons';

const THEME_ORDER: Theme[] = ['paper', 'midnight', 'ocean'];
const THEME_LABEL: Record<Theme, string> = { paper: 'Paper', midnight: 'Midnight', ocean: 'Ocean' };

const root = document.querySelector<HTMLDivElement>('#app')!;
let state: AppState;
let query = '';
let primaryTab: PrimaryTab = 'notes';
let noteView: NoteView = 'all';
let taskView: TaskView = 'open';
let editingNoteId: string | null = null;
let editingTaskId: string | null = null;
let activeModal: 'settings' | 'help' | null = null;

root.innerHTML = `<div class="loading"><span class="spinner"></span> Loading SarojNotes…</div>`;

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character] ?? character);
}

function formatAlert(alertAt?: number): string {
  return alertAt ? new Date(alertAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'No deadline';
}

function toDateTimeLocal(value?: number): string {
  if (!value) return '';
  const date = new Date(value - new Date(value).getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
}

function isOverdue(todo: Todo): boolean {
  return todo.status === 'open' && Boolean(todo.alertAt) && todo.alertAt! < Date.now();
}

/* ---------- Notes tab ---------- */

function notesForView(): Note[] {
  const base = state.notes.filter((note) => {
    if (noteView === 'archived') return note.status === 'archived';
    if (noteView === 'pinned') return note.status === 'active' && note.pinned;
    return note.status === 'active';
  });
  const q = query.trim().toLowerCase();
  if (!q) return base;
  return base.filter((note) =>
    `${note.title} ${note.content} ${note.tags.join(' ')} ${note.source?.title ?? ''} ${note.source?.url ?? ''}`
      .toLowerCase()
      .includes(q)
  );
}

function renderNoteEdit(note: Note): string {
  return `<article class="note editing">
    <form data-edit-form="${note.id}">
      <input name="title" required value="${escapeHtml(note.title)}" placeholder="Note title" />
      <textarea name="content" placeholder="Capture an idea, quote, or plan...">${escapeHtml(note.content)}</textarea>
      <input name="tags" value="${escapeHtml(note.tags.join(', '))}" placeholder="Tags, comma separated" />
      <div class="edit-actions">
        <button class="button small" type="submit">${ICONS.check} Save</button>
        <button class="button small ghost" type="button" data-cancel-edit-note="${note.id}">${ICONS.close} Cancel</button>
      </div>
    </form>
  </article>`;
}

function renderNote(note: Note): string {
  if (editingNoteId === note.id) return renderNoteEdit(note);
  const isArchived = note.status === 'archived';
  const source = note.source
    ? `<a class="source-link" href="${escapeHtml(note.source.url)}" target="_blank" rel="noopener noreferrer">${ICONS.link} <span>${escapeHtml(note.source.title)}</span></a>`
    : '';
  const actions = `<div class="note-actions">
    ${!isArchived ? `<button class="icon-button ${note.pinned ? 'active' : ''}" data-pin="${note.id}" title="${note.pinned ? 'Unpin' : 'Pin'}">${note.pinned ? ICONS.pinFilled : ICONS.pin}</button>` : ''}
    ${!isArchived ? `<button class="icon-button" data-edit-note="${note.id}" title="Edit note">${ICONS.edit}</button>` : ''}
    <button class="icon-button" data-toggle-archive="${note.id}" title="${isArchived ? 'Restore note' : 'Archive note'}">${isArchived ? ICONS.restore : ICONS.archive}</button>
    <button class="icon-button danger" data-delete-note="${note.id}" title="Delete permanently">${ICONS.trash}</button>
  </div>`;
  return `<article class="note ${note.pinned ? 'pinned' : ''}">
    <div class="note-heading">
      <div>
        <span class="eyebrow">${note.pinned ? 'Pinned note' : isArchived ? 'Archived' : 'Note'}</span>
        <h2>${escapeHtml(note.title)}</h2>
      </div>
      ${actions}
    </div>
    ${source}
    <p>${escapeHtml(note.content) || '<span class="muted">No content yet.</span>'}</p>
    ${note.tags.length ? `<div class="tags">${note.tags.map((tag) => `<span>#${escapeHtml(tag)}</span>`).join('')}</div>` : ''}
  </article>`;
}

function renderNotesSection(): string {
  const notes = notesForView();
  const counts = {
    all: state.notes.filter((note) => note.status === 'active').length,
    pinned: state.notes.filter((note) => note.status === 'active' && note.pinned).length,
    archived: state.notes.filter((note) => note.status === 'archived').length
  };
  const empty = query.trim()
    ? { title: 'No matches', hint: 'Try a different search term.' }
    : noteView === 'pinned'
      ? { title: 'Nothing pinned', hint: 'Pin a note to keep it at the top of your list.' }
      : noteView === 'archived'
        ? { title: 'Archive is empty', hint: 'Archived notes will appear here.' }
        : { title: 'No notes yet', hint: 'Write your first note above.' };

  return `<section class="capture">
      <form id="note-form">
        <input name="title" required placeholder="Note title" />
        <textarea name="content" placeholder="Write a note..."></textarea>
        <div class="form-row">
          <input name="tags" placeholder="Tags, comma separated" />
          <button class="button" type="submit">${ICONS.plus} Save note</button>
        </div>
      </form>
    </section>
    <nav class="tabs" role="tablist">
      <button class="tab ${noteView === 'all' ? 'active' : ''}" data-note-view="all">All <span>${counts.all}</span></button>
      <button class="tab ${noteView === 'pinned' ? 'active' : ''}" data-note-view="pinned">Pinned <span>${counts.pinned}</span></button>
      <button class="tab ${noteView === 'archived' ? 'active' : ''}" data-note-view="archived">Archived <span>${counts.archived}</span></button>
    </nav>
    <div class="toolbar">
      <div class="search-field">${ICONS.search}<input id="search" value="${escapeHtml(query)}" placeholder="Search notes" /></div>
      <span>${notes.length} result${notes.length === 1 ? '' : 's'}</span>
    </div>
    <section class="notes">
      ${notes.length ? notes.map(renderNote).join('') : `<div class="empty"><strong>${empty.title}</strong><span>${empty.hint}</span></div>`}
    </section>`;
}

/* ---------- Tasks tab ---------- */

function tasksForView(): Todo[] {
  const base = state.tasks.filter((todo) => {
    if (taskView === 'open') return todo.status === 'open';
    if (taskView === 'completed') return todo.status === 'completed';
    return true;
  });
  const q = query.trim().toLowerCase();
  const filtered = q ? base.filter((todo) => todo.title.toLowerCase().includes(q)) : base;
  return [...filtered].sort((a, b) => {
    if (Boolean(a.alertAt) !== Boolean(b.alertAt)) return a.alertAt ? -1 : 1;
    if (a.alertAt && b.alertAt) return a.alertAt - b.alertAt;
    return b.createdAt - a.createdAt;
  });
}

function renderTaskEdit(todo: Todo): string {
  return `<li class="task editing">
    <form data-edit-task-form="${todo.id}">
      <input name="title" required value="${escapeHtml(todo.title)}" placeholder="Task title" />
      <div class="form-row">
        <select name="priority" aria-label="Priority">
          <option value="low" ${todo.priority === 'low' ? 'selected' : ''}>Low</option>
          <option value="medium" ${todo.priority === 'medium' ? 'selected' : ''}>Medium</option>
          <option value="high" ${todo.priority === 'high' ? 'selected' : ''}>High</option>
        </select>
        <input name="alert" type="datetime-local" value="${toDateTimeLocal(todo.alertAt)}" aria-label="Deadline" />
        <label class="sound-toggle"><input name="sound" type="checkbox" ${todo.soundEnabled ? 'checked' : ''} /> ${ICONS.bell}</label>
      </div>
      <div class="edit-actions">
        <button class="button small" type="submit">${ICONS.check} Save</button>
        <button class="button small ghost" type="button" data-cancel-edit-task="${todo.id}">${ICONS.close} Cancel</button>
      </div>
    </form>
  </li>`;
}

function renderTask(todo: Todo): string {
  if (editingTaskId === todo.id) return renderTaskEdit(todo);
  const overdue = isOverdue(todo);
  return `<li class="task priority-${todo.priority} ${todo.status === 'completed' ? 'done' : ''} ${overdue ? 'overdue' : ''}">
    <label class="task-main">
      <input type="checkbox" data-complete-task="${todo.id}" ${todo.status === 'completed' ? 'checked' : ''} />
      <span class="dot" aria-hidden="true"></span>
      <span class="task-title">${escapeHtml(todo.title)}</span>
    </label>
    <div class="task-meta">
      <small>${todo.alertAt ? ICONS.bell : ''} ${formatAlert(todo.alertAt)} ${overdue ? '<b class="overdue-tag">Overdue</b>' : ''}</small>
      <div class="note-actions">
        <button class="icon-button" data-edit-task="${todo.id}" title="Edit task">${ICONS.edit}</button>
        <button class="icon-button danger" data-delete-task="${todo.id}" title="Delete task">${ICONS.trash}</button>
      </div>
    </div>
  </li>`;
}

function renderTasksSection(): string {
  const tasks = tasksForView();
  const counts = {
    open: state.tasks.filter((todo) => todo.status === 'open').length,
    completed: state.tasks.filter((todo) => todo.status === 'completed').length,
    all: state.tasks.length
  };
  const empty = query.trim()
    ? { title: 'No matches', hint: 'Try a different search term.' }
    : taskView === 'completed'
      ? { title: 'Nothing completed yet', hint: 'Finished tasks will show up here.' }
      : { title: 'No tasks yet', hint: 'Add a task with a deadline to get reminded.' };

  return `<section class="capture">
      <form id="task-form">
        <input name="title" required placeholder="Task title" />
        <div class="form-row">
          <select name="priority" aria-label="Priority">
            <option value="low">Low</option>
            <option value="medium" selected>Medium</option>
            <option value="high">High</option>
          </select>
          <input name="alert" type="datetime-local" aria-label="Deadline" />
        </div>
        <div class="form-row">
          <label class="sound-toggle"><input name="sound" type="checkbox" ${state.settings.defaultSoundEnabled ? 'checked' : ''} /> ${ICONS.bell} Sound</label>
          <button class="button" type="submit">${ICONS.plus} Add task</button>
        </div>
      </form>
    </section>
    <nav class="tabs" role="tablist">
      <button class="tab ${taskView === 'open' ? 'active' : ''}" data-task-view="open">Open <span>${counts.open}</span></button>
      <button class="tab ${taskView === 'completed' ? 'active' : ''}" data-task-view="completed">Completed <span>${counts.completed}</span></button>
      <button class="tab ${taskView === 'all' ? 'active' : ''}" data-task-view="all">All <span>${counts.all}</span></button>
    </nav>
    <div class="toolbar">
      <div class="search-field">${ICONS.search}<input id="search" value="${escapeHtml(query)}" placeholder="Search tasks" /></div>
      <span>${tasks.length} result${tasks.length === 1 ? '' : 's'}</span>
    </div>
    <ul class="task-list">
      ${tasks.length ? tasks.map(renderTask).join('') : `<li class="empty"><strong>${empty.title}</strong><span>${empty.hint}</span></li>`}
    </ul>`;
}

/* ---------- Settings & Help modals ---------- */

function renderSettingsModal(): string {
  return `<div class="modal-overlay" data-modal-overlay>
    <div class="modal">
      <div class="modal-header">
        <h2>Settings</h2>
        <button class="icon-button" type="button" data-close-modal title="Close">${ICONS.close}</button>
      </div>
      <form id="settings-form">
        <label>App name
          <input name="appName" value="${escapeHtml(state.settings.appName)}" placeholder="NotesTask" maxlength="40" />
        </label>
        <p class="modal-hint">Shown at the top of the popup. Leave blank to reset to the default name, "NotesTask".</p>
        <div class="edit-actions">
          <button class="button small" type="submit">${ICONS.check} Save</button>
          <button class="button small ghost" type="button" data-close-modal>${ICONS.close} Cancel</button>
        </div>
      </form>
    </div>
  </div>`;
}

function renderHelpModal(): string {
  return `<div class="modal-overlay" data-modal-overlay>
    <div class="modal">
      <div class="modal-header">
        <h2>${ICONS.help} Help &amp; features</h2>
        <button class="icon-button" type="button" data-close-modal title="Close">${ICONS.close}</button>
      </div>
      <div class="help-section">
        <h3>Notes</h3>
        <ol>
          <li>Type a title and optional content in the capture box, add comma-separated tags, then click <b>Save note</b>.</li>
          <li>Use the <b>All / Pinned / Archived</b> tabs to switch views, and the search box to find notes by title, content, tags, or source.</li>
          <li>Pin a note to keep it at the top, archive it to tuck it away, or delete it permanently with the trash icon.</li>
          <li>Click the pencil icon to edit a note in place.</li>
        </ol>
      </div>
      <div class="help-section">
        <h3>Tasks</h3>
        <ol>
          <li>Add a task title, choose a priority, and optionally set a deadline and sound alert, then click <b>Add task</b>.</li>
          <li>Check the box next to a task to mark it complete; use <b>Open / Completed / All</b> to filter.</li>
          <li>Overdue tasks are highlighted automatically. Edit or delete a task with the icons on the right.</li>
        </ol>
      </div>
      <div class="help-section">
        <h3>Customizing</h3>
        <ul>
          <li>Click the theme button in the header to cycle between Paper, Midnight, and Ocean themes.</li>
          <li>Open <b>Settings</b> (gear icon) to rename the app, shown at the top of the popup. Default name is "NotesTask".</li>
        </ul>
      </div>
      <div class="help-section">
        <p>All notes and tasks are stored locally in your browser via chrome.storage — nothing is sent to a server.</p>
      </div>
    </div>
  </div>`;
}

function bindModalEvents(): void {
  root.querySelector<HTMLButtonElement>('#settings-btn')?.addEventListener('click', () => {
    activeModal = 'settings';
    render();
  });

  root.querySelector<HTMLButtonElement>('#help-btn')?.addEventListener('click', () => {
    activeModal = 'help';
    render();
  });

  root.querySelectorAll<HTMLElement>('[data-modal-overlay]').forEach((overlay) =>
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        activeModal = null;
        render();
      }
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-close-modal]').forEach((button) =>
    button.addEventListener('click', () => {
      activeModal = null;
      render();
    })
  );

  root.querySelector<HTMLFormElement>('#settings-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    state.settings.appName = String(data.get('appName')).trim() || 'NotesTask';
    activeModal = null;
    await saveState(state);
    render();
  });
}

/* ---------- Shell + events ---------- */

function render(): void {
  root.innerHTML = `<div class="app-shell">
    <header>
      <div class="brand">${LOGO_MARK}<div><span class="eyebrow">LOCAL-FIRST NOTEBOOK</span><h1>${escapeHtml(state.settings.appName)}</h1></div></div>
      <div class="header-actions">
        <button id="help-btn" class="icon-button" type="button" title="Help &amp; features">${ICONS.help}</button>
        <button id="settings-btn" class="icon-button" type="button" title="Settings">${ICONS.settings}</button>
        <button id="theme-toggle" class="theme-toggle" type="button" title="Switch theme">
          <span class="theme-swatch"></span>${THEME_LABEL[state.settings.theme]}
        </button>
      </div>
    </header>
    <nav class="primary-tabs">
      <button class="primary-tab ${primaryTab === 'notes' ? 'active' : ''}" data-primary-tab="notes">${ICONS.edit} Notes</button>
      <button class="primary-tab ${primaryTab === 'tasks' ? 'active' : ''}" data-primary-tab="tasks">${ICONS.bell} Tasks</button>
    </nav>
    ${primaryTab === 'notes' ? renderNotesSection() : renderTasksSection()}
    ${activeModal === 'settings' ? renderSettingsModal() : ''}
    ${activeModal === 'help' ? renderHelpModal() : ''}
  </div>`;

  document.documentElement.dataset.theme = state.settings.theme;
  document.title = state.settings.appName;

  root.querySelector<HTMLButtonElement>('#theme-toggle')!.addEventListener('click', async () => {
    const nextIndex = (THEME_ORDER.indexOf(state.settings.theme) + 1) % THEME_ORDER.length;
    state.settings.theme = THEME_ORDER[nextIndex];
    await saveState(state);
    render();
  });

  root.querySelectorAll<HTMLButtonElement>('[data-primary-tab]').forEach((button) =>
    button.addEventListener('click', () => {
      primaryTab = button.dataset.primaryTab as PrimaryTab;
      query = '';
      editingNoteId = null;
      editingTaskId = null;
      render();
    })
  );

  const searchInput = root.querySelector<HTMLInputElement>('#search');
  searchInput?.addEventListener('input', (event) => {
    query = (event.target as HTMLInputElement).value;
    const caret = searchInput.selectionStart;
    render();
    const nextInput = root.querySelector<HTMLInputElement>('#search');
    nextInput?.focus();
    if (caret !== null) nextInput?.setSelectionRange(caret, caret);
  });

  if (primaryTab === 'notes') bindNoteEvents();
  else bindTaskEvents();
  bindModalEvents();
}

function bindNoteEvents(): void {
  root.querySelectorAll<HTMLButtonElement>('[data-note-view]').forEach((button) =>
    button.addEventListener('click', () => {
      noteView = button.dataset.noteView as NoteView;
      editingNoteId = null;
      render();
    })
  );

  root.querySelector<HTMLFormElement>('#note-form')!.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    state.notes.unshift(
      createNote({ title: String(data.get('title')), content: String(data.get('content')), tags: String(data.get('tags')).split(',') })
    );
    await saveState(state);
    render();
  });

  root.querySelectorAll<HTMLButtonElement>('[data-pin]').forEach((button) =>
    button.addEventListener('click', async () => {
      const note = state.notes.find((candidate) => candidate.id === button.dataset.pin);
      if (!note) return;
      Object.assign(note, setNotePinned(note, !note.pinned));
      await saveState(state);
      render();
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-toggle-archive]').forEach((button) =>
    button.addEventListener('click', async () => {
      const note = state.notes.find((candidate) => candidate.id === button.dataset.toggleArchive);
      if (!note) return;
      Object.assign(note, setNoteStatus(note, note.status === 'archived' ? 'active' : 'archived'));
      await saveState(state);
      render();
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-edit-note]').forEach((button) =>
    button.addEventListener('click', () => {
      editingNoteId = button.dataset.editNote ?? null;
      render();
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-cancel-edit-note]').forEach((button) =>
    button.addEventListener('click', () => {
      editingNoteId = null;
      render();
    })
  );

  root.querySelectorAll<HTMLFormElement>('[data-edit-form]').forEach((form) =>
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const note = state.notes.find((candidate) => candidate.id === form.dataset.editForm);
      if (!note) return;
      const data = new FormData(form);
      Object.assign(
        note,
        updateNote(note, { title: String(data.get('title')), content: String(data.get('content')), tags: String(data.get('tags')).split(',') })
      );
      editingNoteId = null;
      await saveState(state);
      render();
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-delete-note]').forEach((button) =>
    button.addEventListener('click', async () => {
      if (!window.confirm('Delete this note permanently? This cannot be undone.')) return;
      state.notes = state.notes.filter((note) => note.id !== button.dataset.deleteNote);
      await saveState(state);
      render();
    })
  );
}

function bindTaskEvents(): void {
  root.querySelectorAll<HTMLButtonElement>('[data-task-view]').forEach((button) =>
    button.addEventListener('click', () => {
      taskView = button.dataset.taskView as TaskView;
      editingTaskId = null;
      render();
    })
  );

  root.querySelector<HTMLFormElement>('#task-form')!.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const value = String(data.get('alert'));
    const alertAt = value ? new Date(value).getTime() : undefined;
    const priority = (String(data.get('priority')) || 'medium') as Todo['priority'];
    const todo = createTodo(String(data.get('title')), alertAt, data.get('sound') === 'on', priority);
    state.tasks.unshift(todo);
    await saveState(state);
    await chrome.runtime.sendMessage({ type: 'schedule-todo', todo });
    render();
  });

  root.querySelectorAll<HTMLInputElement>('[data-complete-task]').forEach((input) =>
    input.addEventListener('change', async () => {
      const todo = state.tasks.find((candidate) => candidate.id === input.dataset.completeTask);
      if (!todo) return;
      Object.assign(todo, updateTodo(todo, { status: input.checked ? 'completed' : 'open', notificationEnabled: !input.checked }));
      await saveState(state);
      await chrome.runtime.sendMessage({ type: 'schedule-todo', todo });
      render();
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-edit-task]').forEach((button) =>
    button.addEventListener('click', () => {
      editingTaskId = button.dataset.editTask ?? null;
      render();
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-cancel-edit-task]').forEach((button) =>
    button.addEventListener('click', () => {
      editingTaskId = null;
      render();
    })
  );

  root.querySelectorAll<HTMLFormElement>('[data-edit-task-form]').forEach((form) =>
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const todo = state.tasks.find((candidate) => candidate.id === form.dataset.editTaskForm);
      if (!todo) return;
      const data = new FormData(form);
      const value = String(data.get('alert'));
      const alertAt = value ? new Date(value).getTime() : undefined;
      Object.assign(
        todo,
        updateTodo(todo, {
          title: String(data.get('title')).trim() || todo.title,
          priority: (String(data.get('priority')) || 'medium') as Todo['priority'],
          alertAt,
          dueAt: alertAt,
          notificationEnabled: Boolean(alertAt),
          soundEnabled: data.get('sound') === 'on'
        })
      );
      editingTaskId = null;
      await saveState(state);
      await chrome.runtime.sendMessage({ type: 'schedule-todo', todo });
      render();
    })
  );

  root.querySelectorAll<HTMLButtonElement>('[data-delete-task]').forEach((button) =>
    button.addEventListener('click', async () => {
      if (!window.confirm('Delete this task permanently?')) return;
      state.tasks = state.tasks.filter((todo) => todo.id !== button.dataset.deleteTask);
      await saveState(state);
      await chrome.alarms.clear(`todo:${button.dataset.deleteTask}`);
      render();
    })
  );
}

loadState().then((loaded) => {
  state = loaded;
  render();
});
