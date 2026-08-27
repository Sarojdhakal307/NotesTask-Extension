import { describe, expect, it } from 'vitest';

function shouldSchedule(status: 'open' | 'completed', alertAt: number | undefined, now: number): boolean {
  return status === 'open' && Boolean(alertAt) && alertAt! > now;
}

function notificationPriority(priority: 'low' | 'medium' | 'high'): number {
  return priority === 'high' ? 2 : priority === 'low' ? 0 : 1;
}

describe('todo alarm rules', () => {
  it('schedules only future open tasks with alerts', () => {
    expect(shouldSchedule('open', 2000, 1000)).toBe(true);
    expect(shouldSchedule('open', 500, 1000)).toBe(false);
    expect(shouldSchedule('completed', 2000, 1000)).toBe(false);
    expect(shouldSchedule('open', undefined, 1000)).toBe(false);
  });

  it('maps task priority to a Chrome notification priority', () => {
    expect(notificationPriority('high')).toBe(2);
    expect(notificationPriority('medium')).toBe(1);
    expect(notificationPriority('low')).toBe(0);
  });
});
