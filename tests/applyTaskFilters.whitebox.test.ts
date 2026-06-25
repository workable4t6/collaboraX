/**
 * White Box Tests — Module 3: Task Filtering & Sorting (Tasks Module)
 */
import { describe, it, expect } from 'vitest';
import { applyTaskFilters } from '../src/lib/applyTaskFilters';
import type { Task } from '../src/types';

const tasks: Task[] = [
  { _id: '1', title: 'Alpha task', completed: false, priority: 'high', createdAt: '2026-05-01', dueDate: '2026-05-25' },
  { _id: '2', title: 'Beta done', completed: true, priority: 'low', createdAt: '2026-05-10', description: 'notes' },
  { _id: '3', title: 'Gamma pending', completed: false, priority: 'medium', createdAt: '2026-05-15' },
];

const defaults = ['createdAt', 'desc', 'all', 'all', 'all', ''] as const;

describe('Module 3: applyTaskFilters — Task List Logic', () => {
  it('WB-17: filter active → excludes completed', () => {
    const result = applyTaskFilters(tasks, ...defaults.slice(0, 2) as ['createdAt', 'desc'], 'active', 'all', 'all', '');
    expect(result.every(t => !t.completed)).toBe(true);
    expect(result).toHaveLength(2);
  });

  it('WB-18: filter completed → only completed tasks', () => {
    const result = applyTaskFilters(tasks, ...defaults.slice(0, 2) as ['createdAt', 'desc'], 'completed', 'all', 'all', '');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Beta done');
  });

  it('WB-19: priority filter high → single match', () => {
    const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'all', 'high', 'all', '');
    expect(result).toHaveLength(1);
    expect(result[0].priority).toBe('high');
  });

  it('WB-20: search query matches title', () => {
    const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'all', 'all', 'all', 'gamma');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Gamma pending');
  });

  it('WB-21: search query matches description', () => {
    const result = applyTaskFilters(tasks, 'createdAt', 'desc', 'all', 'all', 'all', 'notes');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Beta done');
  });

  it('WB-22: sort by priority ascending → low before high', () => {
    const result = applyTaskFilters(tasks, 'priority', 'asc', 'all', 'all', 'all', '');
    expect(result[0].priority).toBe('low');
    expect(result[result.length - 1].priority).toBe('high');
  });
});
