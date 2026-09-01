export type NoteStatus = 'active' | 'archived';
export type TaskStatus = 'open' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type Theme = 'paper' | 'midnight' | 'ocean';
export type NoteView = 'all' | 'pinned' | 'archived';
export type TaskView = 'open' | 'completed' | 'all';
export type PrimaryTab = 'notes' | 'tasks';

export interface Todo {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt?: number;
  alertAt?: number;
  notificationEnabled: boolean;
  soundEnabled: boolean;
  repeatRule: 'none' | 'daily' | 'weekly';
  createdAt: number;
  updatedAt: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  status: NoteStatus;
  pinned: boolean;
  source?: { url: string; title: string };
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  theme: Theme;
  defaultSoundEnabled: boolean;
  appName: string;
}

export interface AppState {
  notes: Note[];
  tasks: Todo[];
  settings: Settings;
}
