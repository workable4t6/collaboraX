export type BoardStatus = 'todo' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high';

export interface TeamMember {
  _id: string;
  name: string;
  email: string;
  role?: 'admin' | 'manager' | 'user';
}

export interface TaskAttachment {
  filename: string;
  mimeType: string;
  size: number;
}

export interface TaskSubmission {
  text?: string;
  filename?: string;
  mimeType?: string;
  size?: number;
  submittedBy?: string | TeamMember;
  submittedAt?: string;
  rating?: 'bad' | 'good' | 'best';
  ratedAt?: string;
}

export interface Task {
  _id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: TaskPriority;
  dueDate?: string;
  reminderAt?: string;
  dependencies?: string[];
  assignedTo?: string | TeamMember | null;
  boardStatus?: BoardStatus;
  userId?: string;
  taskAttachment?: TaskAttachment;
  submission?: TaskSubmission;
  createdAt: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role?: 'admin' | 'manager' | 'user';
  notifPrefs?: NotifPrefs;
  plan?: 'free' | 'pro' | 'business';
  trialActive?: boolean;
  planExpiresAt?: string;
  avatar?: string;
}

export interface NotifPrefs {
  taskReminders: boolean;
  taskAssigned: boolean;
  chatMessages: boolean;
  teamUpdates: boolean;
  weeklyDigest: boolean;
  overdueAlerts: boolean;
}

export type SortOption = 'dueDate' | 'priority' | 'status' | 'createdAt';
export type FilterOption = 'all' | 'active' | 'completed';
export type PriorityFilter = 'all' | TaskPriority;
export type DateFilter = 'all' | 'due-today' | 'due-this-week' | 'created-this-week' | 'created-last-month';
export type TaskViewMode = 'list' | 'board' | 'graph' | 'timeline';

export interface NewTaskForm {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  reminderAt: string;
  dependencies: string[];
  assignedTo: string;
}
