import type { Task, SortOption, FilterOption, PriorityFilter, DateFilter } from '../types';

/** Pure task filter/sort logic (used by useTaskFilters hook). */
export function applyTaskFilters(
  tasks: Task[],
  sortBy: SortOption,
  sortOrder: 'asc' | 'desc',
  filterBy: FilterOption,
  priorityFilter: PriorityFilter,
  dateFilter: DateFilter,
  searchQuery: string,
): Task[] {
  let result = [...tasks];

  if (filterBy === 'active') result = result.filter(t => !t.completed);
  else if (filterBy === 'completed') result = result.filter(t => t.completed);

  if (priorityFilter !== 'all') {
    result = result.filter(t => t.priority === priorityFilter);
  }

  if (dateFilter !== 'all') {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    result = result.filter(t => {
      if (dateFilter === 'due-today') {
        if (!t.dueDate) return false;
        const dueDate = new Date(t.dueDate);
        return dueDate.getFullYear() === today.getFullYear() &&
          dueDate.getMonth() === today.getMonth() &&
          dueDate.getDate() === today.getDate();
      }
      if (dateFilter === 'due-this-week') {
        if (!t.dueDate) return false;
        const dueDate = new Date(t.dueDate);
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        return dueDate >= startOfWeek && dueDate <= endOfWeek;
      }
      if (dateFilter === 'created-this-week') {
        const createdAt = new Date(t.createdAt);
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        return createdAt >= startOfWeek;
      }
      if (dateFilter === 'created-last-month') {
        const createdAt = new Date(t.createdAt);
        const monthAgo = new Date(today);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return createdAt >= monthAgo;
      }
      return true;
    });
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    result = result.filter(
      t =>
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false),
    );
  }

  const priorityOrder = { high: 3, medium: 2, low: 1 };
  result.sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'dueDate') {
      if (!a.dueDate && !b.dueDate) cmp = 0;
      else if (!a.dueDate) cmp = 1;
      else if (!b.dueDate) cmp = -1;
      else cmp = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    } else if (sortBy === 'priority') {
      cmp = priorityOrder[a.priority] - priorityOrder[b.priority];
    } else if (sortBy === 'status') {
      cmp = Number(a.completed) - Number(b.completed);
    } else {
      cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  return result;
}
