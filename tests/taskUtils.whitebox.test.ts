/**
 * White Box Tests — Module 2: Task Utilities (Priority & Assignee)
 */
import { describe, it, expect } from 'vitest';
import { getPriorityStyles, getAssigneeName } from '../src/lib/taskUtils';
import type { Task, TeamMember } from '../src/types';

const team: TeamMember[] = [
  { _id: 'u1', name: 'Ali', email: 'ali@test.com' },
  { _id: 'u2', name: 'Sara', email: 'sara@test.com' },
];

describe('Module 2: getPriorityStyles — Priority Styling', () => {
  it('WB-09: high priority branch', () => {
    const styles = getPriorityStyles('high');
    expect(styles.badge).toContain('error');
  });

  it('WB-10: medium priority branch', () => {
    const styles = getPriorityStyles('medium');
    expect(styles.badge).toContain('warning');
  });

  it('WB-11: low priority branch', () => {
    const styles = getPriorityStyles('low');
    expect(styles.badge).toContain('info');
  });

  it('WB-12: unknown priority → default branch', () => {
    const styles = getPriorityStyles('unknown');
    expect(styles.badge).toContain('secondary');
  });
});

describe('Module 2b: getAssigneeName — Assignee Resolution', () => {
  const base: Task = {
    _id: 't1',
    title: 'Test',
    completed: false,
    priority: 'medium',
    createdAt: '2026-01-01',
  };

  it('WB-13: no assignee → null path', () => {
    expect(getAssigneeName({ ...base, assignedTo: undefined }, team)).toBeNull();
  });

  it('WB-14: populated assignee object → name from object', () => {
    expect(getAssigneeName({ ...base, assignedTo: { _id: 'u1', name: 'Ali', email: 'a@b.com' } }, team)).toBe('Ali');
  });

  it('WB-15: assignee ID string → lookup in team', () => {
    expect(getAssigneeName({ ...base, assignedTo: 'u2' }, team)).toBe('Sara');
  });

  it('WB-16: unknown assignee ID → null fallback', () => {
    expect(getAssigneeName({ ...base, assignedTo: 'missing' }, team)).toBeNull();
  });
});
