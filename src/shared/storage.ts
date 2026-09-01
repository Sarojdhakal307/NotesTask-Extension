import type { AppState, Note, Todo } from './types';

export const STORAGE_KEY = 'sarojnotes-state';

const defaultState: AppState = {
  notes: [],
  tasks: [],
  settings: { theme: 'paper', defaultSoundEnabled: false, appName: 'NotesTask' }
};

export async function loadState(): Promise<AppState> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const stored = result[STORAGE_KEY] as Partial<AppState> | undefined;
  return {
    notes: Array.isArray(stored?.notes) ? stored.notes : [],
    tasks: Array.isArray(stored?.tasks) ? stored.tasks : [],
    settings: { ...defaultState.settings, ...(stored?.settings ?? {}) }
  };
}

export async function saveState(state: AppState): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: state });
}

export function createNote(input: Pick<Note, 'title' | 'content' | 'tags'> & { source?: Note['source'] }, now = Date.now()): Note {
  return {
    id: crypto.randomUUID(),
    title: input.title.trim() || 'Untitled note',
    content: input.content.trim(),
    tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
    status: 'active',
    pinned: false,
    source: input.source,
    createdAt: now,
    updatedAt: now
  };
}

export function updateNote(note: Note, patch: Partial<Pick<Note, 'title' | 'content' | 'tags'>>, now = Date.now()): Note {
  return {
    ...note,
    title: patch.title !== undefined ? patch.title.trim() || 'Untitled note' : note.title,
    content: patch.content !== undefined ? patch.content.trim() : note.content,
    tags: patch.tags !== undefined ? patch.tags.map((tag) => tag.trim()).filter(Boolean) : note.tags,
    updatedAt: now
  };
}

export function setNotePinned(note: Note, pinned: boolean, now = Date.now()): Note {
  return { ...note, pinned, updatedAt: now };
}

export function setNoteStatus(note: Note, status: Note['status'], now = Date.now()): Note {
  return { ...note, status, pinned: status === 'archived' ? false : note.pinned, updatedAt: now };
}

export function createTodo(
  title: string,
  alertAt: number | undefined,
  soundEnabled: boolean,
  priority: Todo['priority'] = 'medium',
  now = Date.now()
): Todo {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    status: 'open',
    priority,
    dueAt: alertAt,
    alertAt,
    notificationEnabled: Boolean(alertAt),
    soundEnabled,
    repeatRule: 'none',
    createdAt: now,
    updatedAt: now
  };
}

export function updateTodo(todo: Todo, patch: Partial<Todo>, now = Date.now()): Todo {
  return { ...todo, ...patch, updatedAt: now };
}
