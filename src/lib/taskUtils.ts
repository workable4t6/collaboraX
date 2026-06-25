import type { Task, TeamMember } from '../types';

export function getPriorityStyles(priority: string) {
  switch (priority) {
    case 'high':
      return { badge: 'text-error bg-error/10', border: 'border-l-error', icon: 'text-error' };
    case 'medium':
      return { badge: 'text-warning bg-warning/10', border: 'border-l-warning', icon: 'text-warning' };
    case 'low':
      return { badge: 'text-info bg-info/10', border: 'border-l-info', icon: 'text-info' };
    default:
      return { badge: 'text-secondary-400 bg-secondary-100', border: 'border-l-secondary-200', icon: 'text-secondary-400' };
  }
}

export function getAssigneeName(task: Task, teamMembers: TeamMember[]) {
  if (!task.assignedTo) return null;
  if (typeof task.assignedTo === 'object') return task.assignedTo.name;
  return teamMembers.find(m => m._id === task.assignedTo)?.name ?? null;
}
