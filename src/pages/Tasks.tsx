import React, { useState, useEffect, useMemo } from 'react';
import { Plus, CheckCircle2, Circle, Trash2, Edit2, X, Check, ArrowUpDown, Calendar as CalendarIcon, Flag, List, Clock, AlertCircle, Bell, Search, MessageSquare, UserPlus, RefreshCw, Paperclip } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useSearchParams } from 'react-router-dom';
import { TaskGraph } from '../components/TaskGraph';
import { AIAssistant } from '../components/AIAssistant';
import { TaskBoard } from '../components/TaskBoard';
import { TaskCollaboration } from '../components/TaskCollaboration';
import { TaskTimeline } from '../components/TaskTimeline';
import { TaskDateFields } from '../components/tasks/TaskDateFields';
import { TaskViewSwitcher } from '../components/tasks/TaskViewSwitcher';
import { TaskDetailButton } from '../components/tasks/TaskDetailModal';
import { useTaskFilters } from '../hooks/useTaskFilters';
import { getAssigneeName, getPriorityStyles } from '../lib/taskUtils';
import { useToast } from '../context/ToastContext';
import type {
  Task, TeamMember, User, SortOption, FilterOption, PriorityFilter, DateFilter, TaskViewMode, BoardStatus,
} from '../types';

interface TasksProps {
  user: User;
  onLogout: () => void;
}

export const Tasks: React.FC<TasksProps> = ({ user, onLogout }) => {
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [newTask, setNewTask] = useState({
    title: '', description: '', priority: 'medium' as const, dueDate: '', reminderAt: '',
    dependencies: [] as string[], assignedTo: '' as string,
  });
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const attachmentInputRef = React.useRef<HTMLInputElement>(null);

  const [searchParams] = useSearchParams();
  const [sortBy, setSortBy] = useState<SortOption>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [viewMode, setViewMode] = useState<TaskViewMode>('list');
  const [error, setError] = useState<string | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [collaborationTask, setCollaborationTask] = useState<Task | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchTasks();
    fetch('/api/team', { credentials: 'include' })
      .then(r => r.ok ? r.json() : { members: [] })
      .then(d => setTeamMembers(d.members || []))
      .catch(() => {});
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks);
      }
    } catch {
      toast.error('Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) {
      setError('Please enter a task title.');
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      let attachmentPayload: Record<string, string> | undefined;
      if (attachmentFile) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(attachmentFile);
        });
        attachmentPayload = { filename: attachmentFile.name, mimeType: attachmentFile.type, data: base64 };
      }

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: newTask.title.trim(),
          description: newTask.description.trim() || undefined,
          priority: newTask.priority,
          dependencies: newTask.dependencies,
          dueDate: newTask.dueDate || null,
          reminderAt: newTask.reminderAt || null,
          assignedTo: newTask.assignedTo || null,
          attachment: attachmentPayload,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setTasks(prev => [data.task, ...prev]);
        setNewTask({ title: '', description: '', priority: 'medium', dueDate: '', reminderAt: '', dependencies: [], assignedTo: '' });
        setAttachmentFile(null);
        setIsAdding(false);
        toast.success('Task created.');
      } else {
        const data = await res.json().catch(() => ({}));
        const msg = data.error || 'Failed to create task. Please try again.';
        setError(msg);
        toast.error(msg);
      }
    } catch {
      const msg = 'Failed to create task. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleComplete = async (task: Task) => {
    // Check dependencies
    const unmetDependencies = task.dependencies?.filter(depId => {
      const depTask = tasks.find(t => t._id === depId);
      return depTask && !depTask.completed;
    }) || [];

    if (!task.completed && unmetDependencies.length > 0) {
      const depTitles = unmetDependencies
        .map(id => tasks.find(t => t._id === id)?.title)
        .filter(Boolean)
        .join(', ');
      
      setError(`Cannot complete task. Please complete dependencies first: ${depTitles}`);
      setTimeout(() => setError(null), 5000);
      return;
    }

    try {
      const res = await fetch(`/api/tasks/${task._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ completed: !task.completed }),
      });

      if (res.ok) {
        setTasks(tasks.map(t => t._id === task._id ? { ...t, completed: !t.completed } : t));
        toast.success(task.completed ? 'Task marked active.' : 'Task completed.');
      } else {
        toast.error('Could not update task.');
      }
    } catch {
      toast.error('Could not update task.');
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) {
        setTasks(tasks.filter(t => t._id !== id));
        toast.success('Task deleted.');
      } else {
        toast.error('Failed to delete task.');
      }
    } catch {
      toast.error('Failed to delete task.');
    }
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editingTask.title.trim()) return;

    try {
      const res = await fetch(`/api/tasks/${editingTask._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: editingTask.title,
          description: editingTask.description,
          priority: editingTask.priority,
          dueDate: editingTask.dueDate || null,
          reminderAt: editingTask.reminderAt || null,
          dependencies: editingTask.dependencies || [],
          assignedTo: typeof editingTask.assignedTo === 'object'
            ? (editingTask.assignedTo as TeamMember)?._id
            : editingTask.assignedTo || null,
        }),
      });

      if (res.ok) {
        setTasks(tasks.map(t => t._id === editingTask._id ? editingTask : t));
        setEditingTask(null);
        toast.success('Task updated.');
      } else {
        toast.error('Failed to update task.');
      }
    } catch {
      toast.error('Failed to update task.');
    }
  };

  const handleBulkUpdate = async (updates: Partial<Task>) => {
    if (selectedTaskIds.length === 0) return;

    try {
      const res = await fetch('/api/tasks/bulk/update', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ids: selectedTaskIds, updates }),
      });

      if (res.ok) {
        setTasks(tasks.map(t => selectedTaskIds.includes(t._id) ? { ...t, ...updates } : t));
        setSelectedTaskIds([]);
        toast.success('Tasks updated.');
      } else {
        toast.error('Bulk update failed.');
      }
    } catch {
      toast.error('Bulk update failed.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTaskIds.length === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedTaskIds.length} tasks?`)) return;

    try {
      const res = await fetch('/api/tasks/bulk/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ids: selectedTaskIds }),
      });

      if (res.ok) {
        setTasks(tasks.filter(t => !selectedTaskIds.includes(t._id)));
        setSelectedTaskIds([]);
        toast.success('Tasks deleted.');
      } else {
        toast.error('Bulk delete failed.');
      }
    } catch {
      toast.error('Bulk delete failed.');
    }
  };

  const toggleSelectAll = () => {
    if (selectedTaskIds.length === filteredAndSortedTasks.length) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(filteredAndSortedTasks.map(t => t._id));
    }
  };

  const toggleSelectTask = (id: string) => {
    setSelectedTaskIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const filteredAndSortedTasks = useTaskFilters(
    tasks, sortBy, sortOrder, filterBy, priorityFilter, dateFilter, searchQuery,
  );

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, progress };
  }, [tasks]);

  const handleBoardStatusChange = async (taskId: string, boardStatus: BoardStatus) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ boardStatus, completed: boardStatus === 'done' }),
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(tasks.map(t => t._id === taskId ? { ...t, ...data.task } : t));
      }
    } catch {
      toast.error('Failed to move task.');
    }
  };

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-5xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h2 className="text-3xl font-bold text-secondary-900 tracking-tight">Tasks</h2>
            <p className="text-secondary-500 mt-1">Organize your workflow and track progress.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <TaskViewSwitcher viewMode={viewMode} onChange={setViewMode} />
            <motion.button 
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-200"
            >
              <Plus className="w-5 h-5" />
              New Task
            </motion.button>
          </div>
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-error/10 border border-error text-error rounded-xl flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                <span className="text-sm font-bold">{error}</span>
              </div>
              <button onClick={() => setError(null)} className="p-1 hover:bg-error/10 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Assistant */}
        <AIAssistant
          tasks={tasks}
          onApplySuggestion={async (taskId, priority) => {
            try {
              const res = await fetch(`/api/tasks/${taskId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ priority }),
              });
              if (res.ok) setTasks(tasks.map(t => t._id === taskId ? { ...t, priority } : t));
            } catch {}
          }}
        />

        {/* Stats Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-secondary-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider">Total Tasks</p>
              <h3 className="text-2xl font-bold text-secondary-900 mt-1">{stats.total}</h3>
            </div>
            <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center text-primary-600">
              <List className="w-6 h-6" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-secondary-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider">Completed</p>
              <h3 className="text-2xl font-bold text-success mt-1">{stats.completed}</h3>
            </div>
            <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center text-success">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-secondary-100 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider">Progress</p>
              <span className="text-xs font-bold text-primary-600">{stats.progress}%</span>
            </div>
            <div className="h-2 bg-secondary-100 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${stats.progress}%` }}
                className="h-full bg-primary-600 rounded-full"
              />
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-col gap-4 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-secondary-200 shadow-sm overflow-x-auto no-scrollbar">
                {[
                  { id: 'all', label: 'All', count: stats.total },
                  { id: 'active', label: 'Active', count: stats.pending },
                  { id: 'completed', label: 'Completed', count: stats.completed }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterBy(f.id as FilterOption)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold capitalize whitespace-nowrap transition-all flex items-center gap-2 ${
                      filterBy === f.id 
                        ? 'bg-secondary-900 text-white shadow-lg shadow-secondary-200' 
                        : 'text-secondary-500 hover:text-secondary-900 hover:bg-secondary-50'
                    }`}
                  >
                    {f.label}
                    <span className={`px-1.5 py-0.5 rounded-lg text-[10px] font-black ${
                      filterBy === f.id ? 'bg-white/20 text-white' : 'bg-secondary-100 text-secondary-500'
                    }`}>
                      {f.count}
                    </span>
                  </button>
                ))}
              </div>

              {filteredAndSortedTasks.length > 0 && viewMode !== 'graph' && viewMode !== 'timeline' && (
                <button 
                  onClick={toggleSelectAll}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white border border-secondary-200 rounded-2xl text-xs font-bold text-secondary-600 hover:bg-secondary-50 transition-all shadow-sm group"
                >
                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                    selectedTaskIds.length === filteredAndSortedTasks.length && filteredAndSortedTasks.length > 0
                      ? 'bg-primary-600 border-primary-600 scale-110' 
                      : 'border-secondary-300 group-hover:border-primary-400'
                  }`}>
                    {selectedTaskIds.length === filteredAndSortedTasks.length && filteredAndSortedTasks.length > 0 && (
                      <Check className="w-3 h-3 text-white" />
                    )}
                  </div>
                  {selectedTaskIds.length === filteredAndSortedTasks.length ? 'Deselect All' : 'Select All'}
                </button>
              )}
            </div>

            <div className="flex-1 max-w-md relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-400 w-4 h-4 group-focus-within:text-primary-500 transition-colors" />
              <input 
                type="text"
                placeholder="Search tasks by title or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-secondary-200 rounded-2xl text-sm font-medium focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none shadow-sm transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-error transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-secondary-200 shadow-sm">
                <div className="px-3 py-2 flex items-center gap-2 border-r border-secondary-100">
                  <ArrowUpDown className="w-4 h-4 text-secondary-400" />
                  <span className="text-[10px] font-black text-secondary-400 uppercase tracking-[0.15em]">Sort</span>
                </div>
                <div className="flex items-center gap-1 px-1">
                  {[
                    { val: 'createdAt', label: 'Added', icon: <Plus className="w-3 h-3" /> },
                    { val: 'dueDate', label: 'Due', icon: <Clock className="w-3 h-3" /> },
                    { val: 'priority', label: 'Rank', icon: <Flag className="w-3 h-3" /> },
                    { val: 'status', label: 'State', icon: <CheckCircle2 className="w-3 h-3" /> }
                  ].map((opt) => {
                    const isActive = sortBy === opt.val;
                    return (
                      <button
                        key={opt.val}
                        onClick={() => {
                          if (isActive) {
                            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSortBy(opt.val as SortOption);
                            setSortOrder(opt.val === 'createdAt' ? 'desc' : 'asc');
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                          isActive 
                            ? 'bg-secondary-900 text-white shadow-lg' 
                            : 'text-secondary-500 hover:text-secondary-900 hover:bg-secondary-50'
                        }`}
                        title={`Sort by ${opt.label} (${sortOrder === 'asc' ? 'Ascending' : 'Descending'})`}
                      >
                        {isActive && opt.icon}
                        {opt.label}
                        {isActive && (
                          <motion.div
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="ml-0.5 text-[10px]"
                          >
                            {sortOrder === 'asc' ? '↑' : '↓'}
                          </motion.div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl border border-secondary-200 shadow-sm transition-all focus-within:border-primary-300 focus-within:ring-4 focus-within:ring-primary-500/5">
                <Flag className="w-4 h-4 text-secondary-400" />
                <select 
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
                  className="text-xs font-black text-secondary-600 uppercase tracking-widest outline-none bg-transparent cursor-pointer min-w-[120px]"
                >
                  <option value="all">All Priorities</option>
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl border border-secondary-200 shadow-sm transition-all focus-within:border-primary-300 focus-within:ring-4 focus-within:ring-primary-500/5">
                <CalendarIcon className="w-4 h-4 text-secondary-400" />
                <select 
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value as DateFilter)}
                  className="text-xs font-black text-secondary-600 uppercase tracking-widest outline-none bg-transparent cursor-pointer min-w-[140px]"
                >
                  <option value="all">All Time</option>
                  <option value="due-today">Due Today</option>
                  <option value="due-this-week">Due This Week</option>
                  <option value="created-this-week">Created This Week</option>
                  <option value="created-last-month">Created Last Month</option>
                </select>
              </div>
            </div>
            
            {(priorityFilter !== 'all' || dateFilter !== 'all' || filterBy !== 'all' || searchQuery !== '') && (
              <motion.button 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => { 
                  setPriorityFilter('all'); 
                  setDateFilter('all'); 
                  setFilterBy('all'); 
                  setSearchQuery('');
                }}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-primary-600 hover:text-primary-700 bg-primary-50/50 hover:bg-primary-50 rounded-xl transition-all"
              >
                <RefreshCw className="w-3 h-3" />
                Reset all filters
              </motion.button>
            )}
          </div>
        </div>

        {/* Bulk Action Bar */}
        <AnimatePresence>
          {selectedTaskIds.length > 0 && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-secondary-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6 border border-white/10 backdrop-blur-lg"
            >
              <div className="flex items-center gap-3 pr-6 border-r border-white/10">
                <span className="text-sm font-bold">{selectedTaskIds.length} tasks selected</span>
                <button 
                  onClick={() => setSelectedTaskIds([])}
                  className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleBulkUpdate({ completed: true })}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 rounded-xl text-xs font-bold transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  Complete
                </button>
                <button 
                  onClick={() => handleBulkUpdate({ completed: false })}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 rounded-xl text-xs font-bold transition-colors"
                >
                  <Circle className="w-4 h-4 text-secondary-400" />
                  Active
                </button>
                
                <div className="h-4 w-px bg-white/10 mx-2" />

                <div className="flex items-center gap-1">
                  {['low', 'medium', 'high'].map((p) => (
                    <button
                      key={p}
                      onClick={() => handleBulkUpdate({ priority: p as any })}
                      className={`px-3 py-1.5 hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${
                        p === 'high' ? 'text-error' : p === 'medium' ? 'text-warning' : 'text-info'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="h-4 w-px bg-white/10 mx-2" />

                <button 
                  onClick={handleBulkDelete}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-error/20 text-error rounded-xl text-xs font-bold transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Task Content */}
        <div className={viewMode === 'list' ? 'flex flex-col gap-3' : 'w-full'}>
          {/* Add Task Inline Form */}
          <AnimatePresence>
            {isAdding && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`bg-white p-6 rounded-2xl border-2 border-primary-500 shadow-xl z-10 ${viewMode !== 'list' ? 'mb-6' : ''}`}
              >
                <form onSubmit={handleCreateTask} noValidate>
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-secondary-900">Create New Task</h3>
                      <button type="button" onClick={() => setIsAdding(false)} className="p-1 hover:bg-secondary-100 rounded-lg">
                        <X className="w-5 h-5 text-secondary-400" />
                      </button>
                    </div>
                    <input
                      autoFocus
                      type="text"
                      placeholder="Task title..."
                      className="w-full text-xl font-bold outline-none placeholder:text-secondary-200 border-b border-secondary-100 pb-2 focus:border-primary-500 transition-colors"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                    />
                    <textarea
                      placeholder="Add more details..."
                      className="w-full text-sm text-secondary-600 outline-none resize-none placeholder:text-secondary-300 min-h-[80px]"
                      value={newTask.description}
                      onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    />
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex-1 min-w-[140px] flex items-center gap-2 px-3 py-2.5 bg-secondary-50 rounded-xl border border-secondary-100">
                        <Flag className="w-4 h-4 text-secondary-400" />
                        <select 
                          value={newTask.priority}
                          onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as any })}
                          className="flex-1 bg-transparent text-sm font-bold outline-none cursor-pointer"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    <TaskDateFields
                      dueDate={newTask.dueDate}
                      reminderAt={newTask.reminderAt}
                      onDueDateChange={v => setNewTask({ ...newTask, dueDate: v })}
                      onReminderChange={v => setNewTask({ ...newTask, reminderAt: v })}
                    />

                    </div>

                    {/* Dependency Selector */}
                    {teamMembers.length > 0 && (
                      <div className="flex-1 min-w-[180px] flex items-center gap-2 px-3 py-2.5 bg-secondary-50 rounded-xl border border-secondary-100">
                        <UserPlus className="w-4 h-4 text-secondary-400" />
                        <select
                          value={newTask.assignedTo}
                          onChange={e => setNewTask({ ...newTask, assignedTo: e.target.value })}
                          className="flex-1 bg-transparent text-sm font-bold outline-none cursor-pointer"
                        >
                          <option value="">Unassigned</option>
                          {teamMembers.filter(m => m._id !== user?._id).map(m => (
                            <option key={m._id} value={m._id}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* File attachment */}
                    <div className="w-full">
                      <input ref={attachmentInputRef} type="file" className="hidden"
                        onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setAttachmentFile(f); }} />
                      {attachmentFile ? (
                        <div className="flex items-center gap-2 px-3 py-2.5 bg-primary-50 border border-primary-200 rounded-xl text-sm">
                          <Paperclip className="w-4 h-4 text-primary-500 flex-shrink-0" />
                          <span className="flex-1 font-bold text-primary-700 truncate">{attachmentFile.name}</span>
                          <button type="button" onClick={() => setAttachmentFile(null)} className="text-secondary-400 hover:text-error ml-1"><X className="w-4 h-4" /></button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => attachmentInputRef.current?.click()}
                          className="w-full flex items-center gap-2 px-3 py-2.5 bg-secondary-50 border border-secondary-100 rounded-xl text-sm text-secondary-400 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors">
                          <Paperclip className="w-4 h-4" /> Attach a file (optional)
                        </button>
                      )}
                    </div>

                    {tasks.length > 0 && (
                      <div className="space-y-2 w-full">
                        <label className="text-xs font-bold text-secondary-400 uppercase tracking-wider">Dependencies</label>
                        <div className="max-h-32 overflow-y-auto p-3 bg-secondary-50 rounded-xl border border-secondary-100 space-y-2">
                          {tasks.map(t => (
                            <label key={t._id} className="flex items-center gap-2 cursor-pointer group">
                              <input 
                                type="checkbox"
                                checked={newTask.dependencies.includes(t._id)}
                                onChange={(e) => {
                                  const deps = e.target.checked 
                                    ? [...newTask.dependencies, t._id]
                                    : newTask.dependencies.filter(id => id !== t._id);
                                  setNewTask({ ...newTask, dependencies: deps });
                                }}
                                className="w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                              />
                              <span className="text-sm text-secondary-600 group-hover:text-secondary-900 transition-colors">{t.title}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={!newTask.title.trim() || isCreating}
                        className="w-full sm:w-auto px-8 py-2.5 text-sm font-bold bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-all disabled:opacity-50 shadow-md shadow-primary-100"
                      >
                        {isCreating ? 'Adding...' : 'Add Task'}
                      </button>
                    </div>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Task List Items */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-4"></div>
              <p className="text-secondary-400 font-medium">Loading your tasks...</p>
            </div>
          ) : filteredAndSortedTasks.length === 0 && !isAdding ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-24 bg-white rounded-3xl border-2 border-dashed border-secondary-100"
            >
              <div className="w-20 h-20 bg-secondary-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-secondary-200" />
              </div>
              <h3 className="text-xl font-bold text-secondary-900">All caught up!</h3>
              <p className="text-secondary-500 mt-2 max-w-xs mx-auto">No tasks found matching your criteria. Time to relax or start something new.</p>
              <button 
                onClick={() => {setFilterBy('all'); setIsAdding(true);}}
                className="mt-8 text-primary-600 font-bold hover:underline"
              >
                Create a new task
              </button>
            </motion.div>
          ) : viewMode === 'graph' ? (
            <TaskGraph 
              tasks={filteredAndSortedTasks} 
              onTaskClick={(task) => setEditingTask(task)} 
            />
          ) : viewMode === 'timeline' ? (
            <TaskTimeline
              tasks={filteredAndSortedTasks}
              onTaskClick={(task) => setCollaborationTask(task)}
            />
          ) : viewMode === 'board' ? (
            <TaskBoard 
              tasks={filteredAndSortedTasks}
              onToggleComplete={handleToggleComplete}
              onEdit={(task) => setEditingTask(task)}
              onDelete={handleDeleteTask}
              onCollaborate={(task) => setCollaborationTask(task)}
              onBoardStatusChange={handleBoardStatusChange}
              getPriorityStyles={getPriorityStyles}
              selectedTaskIds={selectedTaskIds}
              onSelectTask={toggleSelectTask}
            />
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredAndSortedTasks.map((task) => {
                const styles = getPriorityStyles(task.priority);
                const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed;

                return (
                  <motion.div
                    layout
                    key={task._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`task-card group relative bg-white p-5 rounded-2xl border-2 transition-all duration-300 ${
                      task.completed 
                        ? 'border-secondary-50 opacity-60' 
                        : `border-secondary-100 hover:border-primary-100 hover:shadow-xl hover:shadow-primary-50/50 ${styles.border} border-l-4`
                    } ${selectedTaskIds.includes(task._id) ? 'border-primary-500 bg-primary-50/10' : ''}`}
                  >
                    {editingTask?._id === task._id ? (
                      <form onSubmit={handleUpdateTask} className="space-y-4">
                        <input
                          autoFocus
                          type="text"
                          className="w-full font-bold text-lg outline-none border-b border-secondary-100 pb-1"
                          value={editingTask.title}
                          onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                        />
                        <textarea
                          className="w-full text-sm text-secondary-600 outline-none resize-none min-h-[60px]"
                          value={editingTask.description}
                          onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                        />
                        <div className="flex items-center gap-3 flex-wrap">
                          <select 
                            value={editingTask.priority}
                            onChange={(e) => setEditingTask({ ...editingTask, priority: e.target.value as any })}
                            className="flex-1 min-w-[100px] px-3 py-2 bg-secondary-50 rounded-xl text-xs font-bold outline-none"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                          {teamMembers.length > 0 && (
                            <select
                              value={typeof editingTask.assignedTo === 'object' ? (editingTask.assignedTo as TeamMember)?._id : (editingTask.assignedTo || '')}
                              onChange={e => setEditingTask({ ...editingTask, assignedTo: e.target.value || null })}
                              className="flex-1 min-w-[140px] px-3 py-2 bg-secondary-50 rounded-xl text-xs font-bold outline-none"
                            >
                              <option value="">Unassigned</option>
                              {teamMembers.filter(m => m._id !== user?._id).map(m => (
                                <option key={m._id} value={m._id}>{m.name}</option>
                              ))}
                            </select>
                          )}
                        </div>
                        <TaskDateFields
                          size="sm"
                          dueDate={editingTask.dueDate ? new Date(editingTask.dueDate).toISOString().split('T')[0] : ''}
                          reminderAt={editingTask.reminderAt ? new Date(editingTask.reminderAt).toISOString().slice(0, 16) : ''}
                          onDueDateChange={v => setEditingTask({ ...editingTask, dueDate: v })}
                          onReminderChange={v => setEditingTask({ ...editingTask, reminderAt: v })}
                        />

                        {/* Edit Dependency Selector */}
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider">Dependencies</label>
                          <div className="max-h-24 overflow-y-auto p-2 bg-secondary-50 rounded-xl border border-secondary-100 space-y-1">
                            {tasks.filter(t => t._id !== editingTask._id).map(t => (
                              <label key={t._id} className="flex items-center gap-2 cursor-pointer">
                                <input 
                                  type="checkbox"
                                  checked={editingTask.dependencies?.includes(t._id)}
                                  onChange={(e) => {
                                    const deps = e.target.checked 
                                      ? [...(editingTask.dependencies || []), t._id]
                                      : (editingTask.dependencies || []).filter(id => id !== t._id);
                                    setEditingTask({ ...editingTask, dependencies: deps });
                                  }}
                                  className="w-3 h-3 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="text-xs text-secondary-600">{t.title}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button type="button" onClick={() => setEditingTask(null)} className="px-4 py-2 text-xs font-bold text-secondary-500 hover:bg-secondary-50 rounded-lg">Cancel</button>
                          <button type="submit" className="px-4 py-2 text-xs font-bold bg-primary-600 text-white rounded-lg hover:bg-primary-700">Save Changes</button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start gap-5">
                        {/* Selection Checkbox */}
                        <div className={`mt-2 transition-opacity ${selectedTaskIds.includes(task._id) ? 'opacity-100' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100'}`}>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSelectTask(task._id);
                            }}
                            className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                              selectedTaskIds.includes(task._id) 
                                ? 'bg-primary-600 border-primary-600' 
                                : 'bg-white border-secondary-300'
                            }`}
                          >
                            {selectedTaskIds.includes(task._id) && <Check className="w-3.5 h-3.5 text-white" />}
                          </button>
                        </div>

                        <button
                          onClick={() => handleToggleComplete(task)}
                          className={`mt-1 flex-shrink-0 transition-all duration-300 transform hover:scale-110 ${
                            task.completed ? 'text-success' : 'text-secondary-200 hover:text-primary-500'
                          }`}
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-7 h-7" />
                          ) : (
                            <Circle className="w-7 h-7" />
                          )}
                        </button>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center flex-wrap gap-2 mb-1">
                            <h3 className={`text-lg font-bold truncate transition-all ${task.completed ? 'text-secondary-300 line-through' : 'text-secondary-900'}`}>
                              {task.title}
                            </h3>
                            <span className={`text-[10px] uppercase tracking-widest font-black px-2.5 py-0.5 rounded-lg ${styles.badge}`}>
                              {task.priority}
                            </span>
                            {getAssigneeName(task, teamMembers) && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-info/10 text-info flex items-center gap-1">
                                <UserPlus className="w-3 h-3" />
                                {getAssigneeName(task, teamMembers)}
                              </span>
                            )}
                          </div>
                          
                          {task.description && (
                            <p className={`text-sm line-clamp-2 leading-relaxed ${task.completed ? 'text-secondary-200' : 'text-secondary-500'}`}>
                              {task.description}
                            </p>
                          )}

                          {/* Dependency Progress Indicator */}
                          {task.dependencies && task.dependencies.length > 0 && (
                            <div className="mt-4 space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider">Dependency Progress</span>
                                <span className="text-[10px] font-bold text-primary-600">
                                  {(() => {
                                    const completed = task.dependencies.filter(id => tasks.find(t => t._id === id)?.completed).length;
                                    return `${completed}/${task.dependencies.length}`;
                                  })()}
                                </span>
                              </div>
                              <div className="h-1.5 bg-secondary-100 rounded-full overflow-hidden">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ 
                                    width: `${(task.dependencies.filter(id => tasks.find(t => t._id === id)?.completed).length / task.dependencies.length) * 100}%` 
                                  }}
                                  className="h-full bg-primary-500 rounded-full"
                                />
                              </div>
                            </div>
                          )}

                          {/* Dependency Visualization */}
                          {task.dependencies && task.dependencies.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {task.dependencies.map(depId => {
                                const depTask = tasks.find(t => t._id === depId);
                                if (!depTask) return null;
                                return (
                                  <div 
                                    key={depId}
                                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                      depTask.completed 
                                        ? 'bg-success/5 border-success/20 text-success' 
                                        : 'bg-warning/5 border-warning/20 text-warning'
                                    }`}
                                  >
                                    {depTask.completed ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                    <span className="truncate max-w-[100px]">{depTask.title}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          
                          <div className="flex flex-wrap items-center gap-4 mt-4">
                            {task.dueDate && (
                              <div className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg ${
                                isOverdue ? 'bg-error/10 text-error' : 'bg-secondary-50 text-secondary-500'
                              }`}>
                                {isOverdue ? <AlertCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                                {isOverdue ? 'Overdue' : 'Due'} {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                              </div>
                            )}
                            {task.reminderAt && (
                              <div className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg bg-primary-50 text-primary-600">
                                <Bell className="w-3.5 h-3.5" />
                                {new Date(task.reminderAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </div>
                            )}
                            <div className="flex items-center gap-1.5 text-xs font-bold text-secondary-300">
                              <CalendarIcon className="w-3.5 h-3.5" />
                              {new Date(task.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0">
                          <TaskDetailButton
                            task={task}
                            user={user}
                            onTaskUpdated={updated => setTasks(prev => prev.map(t => t._id === updated._id ? updated : t))}
                          />
                          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200">
                            <button
                              onClick={() => setCollaborationTask(task)}
                              className="p-2 text-secondary-400 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
                              title="Comments & files"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditingTask(task)}
                              className="p-2 text-secondary-400 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
                              title="Edit task"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTask(task._id)}
                              className="p-2 text-secondary-400 hover:text-error hover:bg-error/10 rounded-xl transition-colors"
                              title="Delete task"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>

      <AnimatePresence>
        {collaborationTask && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 z-40"
              onClick={() => setCollaborationTask(null)}
            />
            <TaskCollaboration
              taskId={collaborationTask._id}
              taskTitle={collaborationTask.title}
              currentUserId={user._id}
              onClose={() => setCollaborationTask(null)}
            />
          </>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};
