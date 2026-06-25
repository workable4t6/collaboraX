import { useMemo } from 'react';
import type { Task, SortOption, FilterOption, PriorityFilter, DateFilter } from '../types';
import { applyTaskFilters } from '../lib/applyTaskFilters';

export function useTaskFilters(
  tasks: Task[],
  sortBy: SortOption,
  sortOrder: 'asc' | 'desc',
  filterBy: FilterOption,
  priorityFilter: PriorityFilter,
  dateFilter: DateFilter,
  searchQuery: string,
) {
  return useMemo(
    () => applyTaskFilters(tasks, sortBy, sortOrder, filterBy, priorityFilter, dateFilter, searchQuery),
    [tasks, sortBy, sortOrder, filterBy, priorityFilter, dateFilter, searchQuery],
  );
}
