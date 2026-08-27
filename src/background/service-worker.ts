import { createNote, loadState, saveState } from '../shared/storage';
import type { AppState, Todo } from '../shared/types';

const SWEEP_ALARM = 'sarojnotes:sweep';

function alarmName(todoId: string): string {
  return `todo:${todoId}`;
}

function notificationPriority(priority: Todo['priority']): number {
  return priority === 'high' ? 2 : priority === 'low' ? 0 : 1;
}

let offscreenReady: Promise<void> | null = null;

/** MV3 service workers cannot play audio directly; an offscreen document can. */
async function ensureOffscreenDocument(): Promise<void> {
  if (!offscreenReady) {
    offscreenReady = (async () => {
      const hasDocument = await chrome.offscreen.hasDocument();
      if (hasDocument) return;
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK],
        justification: 'Play an alert sound when a task becomes due.'
      });
    })();
  }
  await offscreenReady;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function playAlertSound(): Promise<void> {
  await ensureOffscreenDocument();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await chrome.runtime.sendMessage({ type: 'play-alert-sound' });
      return;
    } catch {
      await wait(120);
    }
  }
  console.error('SarojNotes could not reach the offscreen document to play the alert sound.');
}

function fireTaskNotification(todo: Todo): Promise<void> {
  if (todo.soundEnabled) void playAlertSound();
  return new Promise((resolve) => {
    chrome.notifications.create(
      `todo-alert:${todo.id}:${Date.now()}`,
      {
        type: 'basic',
        title: todo.status === 'open' ? 'SarojNotes task overdue' : 'SarojNotes task reminder',
        message: todo.title,
        iconUrl: 'icons/icon-48.png',
        priority: notificationPriority(todo.priority),
        silent: true
      },
      () => {
        if (chrome.runtime.lastError) console.error('SarojNotes notification failed:', chrome.runtime.lastError.message);
        resolve();
      }
    );
  });
}

function applyPostNotification(todo: Todo, now = Date.now()): void {
  if (todo.repeatRule === 'none') {
    todo.notificationEnabled = false;
  } else {
    const interval = todo.repeatRule === 'daily' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    todo.alertAt = now + interval;
  }
  todo.updatedAt = now;
}

/** Fires a notification right away for a task whose alert time has already passed, or schedules an alarm for a future one. */
async function syncTodo(todo: Todo): Promise<void> {
  await chrome.alarms.clear(alarmName(todo.id));
  if (todo.status !== 'open' || !todo.alertAt || !todo.notificationEnabled) return;
  if (todo.alertAt <= Date.now()) {
    await fireTaskNotification(todo);
    applyPostNotification(todo);
    if (todo.notificationEnabled) await chrome.alarms.create(alarmName(todo.id), { when: todo.alertAt });
  } else {
    await chrome.alarms.create(alarmName(todo.id), { when: todo.alertAt });
  }
}

async function scheduleTodoById(todoId: string): Promise<void> {
  const state = await loadState();
  const todo = state.tasks.find((candidate) => candidate.id === todoId);
  if (!todo) {
    await chrome.alarms.clear(alarmName(todoId));
    return;
  }
  await syncTodo(todo);
  await saveState(state);
}

/** Catches alerts that were missed while Chrome or the service worker was not running. */
async function sweepOverdueTasks(): Promise<void> {
  const state = await loadState();
  let changed = false;
  for (const todo of state.tasks) {
    if (todo.status === 'open' && todo.alertAt && todo.notificationEnabled && todo.alertAt <= Date.now()) {
      await fireTaskNotification(todo);
      applyPostNotification(todo);
      changed = true;
    }
  }
  if (changed) await saveState(state);
}

async function scheduleAllTodos(): Promise<void> {
  const state: AppState = await loadState();
  for (const todo of state.tasks) await syncTodo(todo);
  await saveState(state);
  await chrome.alarms.create(SWEEP_ALARM, { periodInMinutes: 1 });
}

chrome.runtime.onMessage.addListener((message: { type?: string; todo?: Todo }) => {
  if (message.type === 'schedule-todo' && message.todo) void scheduleTodoById(message.todo.id);
  if (message.type === 'reschedule-all') void scheduleAllTodos();
});

chrome.runtime.onInstalled.addListener(() => {
  void scheduleAllTodos();
  chrome.contextMenus.create({ id: 'save-selection', title: 'Save selection to SarojNotes', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'save-page', title: 'Save page to SarojNotes', contexts: ['page'] });
  chrome.contextMenus.create({ id: 'open-sarojnotes', title: 'Open SarojNotes', contexts: ['action'] });
});

chrome.runtime.onStartup.addListener(() => void scheduleAllTodos());

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'open-sarojnotes') {
    await chrome.action.openPopup();
    return;
  }
  if (info.menuItemId !== 'save-selection' && info.menuItemId !== 'save-page') return;
  const state = await loadState();
  const note = createNote({
    title: tab?.title || 'Captured note',
    content: info.menuItemId === 'save-selection' ? info.selectionText || '' : '',
    tags: [],
    source: tab?.url && tab.title ? { url: tab.url, title: tab.title } : undefined
  });
  state.notes.unshift(note);
  await saveState(state);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'capture-note') await chrome.action.openPopup();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === SWEEP_ALARM) {
    await sweepOverdueTasks();
    return;
  }
  if (!alarm.name.startsWith('todo:')) return;
  await scheduleTodoById(alarm.name.slice(5));
});

chrome.notifications.onClicked.addListener((notificationId) => {
  if (notificationId.startsWith('todo-alert:')) void chrome.action.openPopup();
});
