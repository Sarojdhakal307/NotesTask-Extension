import { describe, expect, it } from 'vitest';
import { createNote, createTodo, setNotePinned, setNoteStatus, updateNote, updateTodo } from '../src/shared/storage';

describe('SarojNotes storage models', () => {
  it('creates a normalized note', () => {
    const note = createNote({ title: '  Idea  ', content: '  Capture this  ', tags: [' work ', ''] }, 100);
    expect(note.title).toBe('Idea');
    expect(note.content).toBe('Capture this');
    expect(note.tags).toEqual(['work']);
    expect(note.pinned).toBe(false);
    expect(note.status).toBe('active');
  });

  it('creates and updates a task with a deadline and priority', () => {
    const todo = createTodo('Review pull request', 2000, true, 'high', 1000);
    expect(todo.priority).toBe('high');
    expect(todo.notificationEnabled).toBe(true);
    expect(todo.alertAt).toBe(2000);
    expect(todo.dueAt).toBe(2000);
    const completed = updateTodo(todo, { status: 'completed', notificationEnabled: false }, 3000);
    expect(completed.status).toBe('completed');
    expect(completed.updatedAt).toBe(3000);
  });

  it('defaults task priority to medium and allows no deadline', () => {
    const todo = createTodo('Untitled task', undefined, false);
    expect(todo.priority).toBe('medium');
    expect(todo.alertAt).toBeUndefined();
    expect(todo.notificationEnabled).toBe(false);
  });

  it('normalizes edits to a note', () => {
    const note = createNote({ title: 'Idea', content: 'Draft', tags: ['a'] }, 100);
    const edited = updateNote(note, { title: '  New title  ', content: '  New content  ', tags: [' b ', 'c'] }, 200);
    expect(edited.title).toBe('New title');
    expect(edited.content).toBe('New content');
    expect(edited.tags).toEqual(['b', 'c']);
    expect(edited.updatedAt).toBe(200);
  });

  it('toggles pin state', () => {
    const note = createNote({ title: 'Idea', content: '', tags: [] }, 100);
    const pinned = setNotePinned(note, true, 200);
    expect(pinned.pinned).toBe(true);
    expect(pinned.updatedAt).toBe(200);
  });

  it('unpins a note when it is archived', () => {
    const note = setNotePinned(createNote({ title: 'Idea', content: '', tags: [] }, 100), true, 100);
    const archived = setNoteStatus(note, 'archived', 300);
    expect(archived.status).toBe('archived');
    expect(archived.pinned).toBe(false);
  });
});
