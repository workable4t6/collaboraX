import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, Clock, Flag, CheckCircle2, Circle, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DashboardLayout } from '../components/DashboardLayout';

interface Task {
  _id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: string;
}

interface CalendarProps {
  user: any;
  onLogout: () => void;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-error/90 text-white',
  medium: 'bg-warning/90 text-white',
  low: 'bg-info/90 text-white',
};

const PRIORITY_DOT: Record<string, string> = {
  high: 'bg-error',
  medium: 'bg-warning',
  low: 'bg-info',
};

export const Calendar: React.FC<CalendarProps> = ({ user, onLogout }) => {
  const today = new Date();
  const [currentDate, setCurrentDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedDateTasks, setSelectedDateTasks] = useState<Task[]>([]);
  const [showDayPanel, setShowDayPanel] = useState(false);
  const [view, setView] = useState<'month' | 'upcoming'>('month');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks);
      }
    } catch {
      // silent fail
    } finally {
      setLoading(false);
    }
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Map tasks by date string "YYYY-MM-DD"
  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasks.forEach(t => {
      if (!t.dueDate) return;
      const key = new Date(t.dueDate).toISOString().split('T')[0];
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });
    return map;
  }, [tasks]);

  const getDateKey = (d: Date) => d.toISOString().split('T')[0];

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const handleDayClick = (date: Date) => {
    const key = getDateKey(date);
    const dayTasks = tasksByDate[key] || [];
    setSelectedDate(date);
    setSelectedDateTasks(dayTasks);
    setShowDayPanel(true);
  };

  const isToday = (d: Date) =>
    d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();

  const isSelected = (d: Date) =>
    selectedDate &&
    d.getDate() === selectedDate.getDate() &&
    d.getMonth() === selectedDate.getMonth() &&
    d.getFullYear() === selectedDate.getFullYear();

  // Calendar grid cells
  const cells: { date: Date; currentMonth: boolean }[] = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push({ date: new Date(year, month - 1, daysInPrevMonth - firstDay + i + 1), currentMonth: false });
  }
  for (let i = 1; i <= daysInMonth; i++) {
    cells.push({ date: new Date(year, month, i), currentMonth: true });
  }
  const remaining = 42 - cells.length;
  for (let i = 1; i <= remaining; i++) {
    cells.push({ date: new Date(year, month + 1, i), currentMonth: false });
  }

  // Upcoming tasks
  const upcomingTasks = useMemo(() => {
    const now = new Date();
    return tasks
      .filter(t => t.dueDate && !t.completed && new Date(t.dueDate) >= new Date(now.toDateString()))
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 20);
  }, [tasks]);

  const overdueTasks = useMemo(() => {
    const now = new Date();
    return tasks.filter(t => t.dueDate && !t.completed && new Date(t.dueDate) < new Date(now.toDateString()));
  }, [tasks]);

  const toggleComplete = async (task: Task) => {
    try {
      const res = await fetch(`/api/tasks/${task._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (res.ok) {
        const updated = tasks.map(t => t._id === task._id ? { ...t, completed: !t.completed } : t);
        setTasks(updated);
        setSelectedDateTasks(prev => prev.map(t => t._id === task._id ? { ...t, completed: !t.completed } : t));
      }
    } catch { /* silent */ }
  };

  const monthTaskCount = useMemo(() => {
    return tasks.filter(t => {
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate);
      return d.getMonth() === month && d.getFullYear() === year;
    }).length;
  }, [tasks, month, year]);

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold text-secondary-900 tracking-tight">Calendar</h2>
            <p className="text-secondary-500 mt-1">View tasks by due date and plan your schedule.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-white border border-secondary-200 rounded-xl p-1 shadow-sm">
              <button
                onClick={() => setView('month')}
                className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${view === 'month' ? 'bg-secondary-900 text-white shadow' : 'text-secondary-500 hover:text-secondary-900'}`}
              >
                Month
              </button>
              <button
                onClick={() => setView('upcoming')}
                className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${view === 'upcoming' ? 'bg-secondary-900 text-white shadow' : 'text-secondary-500 hover:text-secondary-900'}`}
              >
                Upcoming
              </button>
            </div>
          </div>
        </div>

        {/* Overdue Banner */}
        <AnimatePresence>
          {overdueTasks.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-error/10 border border-error/20 rounded-xl flex items-center gap-3"
            >
              <AlertCircle className="w-5 h-5 text-error flex-shrink-0" />
              <p className="text-sm font-bold text-error">
                {overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}: {overdueTasks.slice(0, 2).map(t => t.title).join(', ')}{overdueTasks.length > 2 ? ` and ${overdueTasks.length - 2} more` : ''}.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {view === 'month' ? (
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Calendar */}
            <div className="flex-1">
              <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden">
                {/* Month Nav */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-secondary-100">
                  <button onClick={prevMonth} className="p-2 hover:bg-secondary-100 rounded-xl transition-colors">
                    <ChevronLeft className="w-5 h-5 text-secondary-600" />
                  </button>
                  <div className="text-center">
                    <h3 className="text-xl font-bold text-secondary-900">{MONTHS[month]} {year}</h3>
                    <p className="text-xs text-secondary-400 mt-0.5">{monthTaskCount} task{monthTaskCount !== 1 ? 's' : ''} this month</p>
                  </div>
                  <button onClick={nextMonth} className="p-2 hover:bg-secondary-100 rounded-xl transition-colors">
                    <ChevronRight className="w-5 h-5 text-secondary-600" />
                  </button>
                </div>

                {/* Day headers */}
                <div className="grid grid-cols-7 border-b border-secondary-100">
                  {DAYS.map(d => (
                    <div key={d} className="text-center py-3 text-xs font-black text-secondary-400 uppercase tracking-wider">
                      {d}
                    </div>
                  ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-7">
                  {cells.map(({ date, currentMonth }, idx) => {
                    const key = getDateKey(date);
                    const dayTasks = tasksByDate[key] || [];
                    const hasOverdue = dayTasks.some(t => !t.completed && new Date(t.dueDate!) < today);
                    const hasActive = dayTasks.some(t => !t.completed);
                    const allDone = dayTasks.length > 0 && dayTasks.every(t => t.completed);

                    return (
                      <motion.button
                        key={idx}
                        whileHover={{ backgroundColor: '#f8fafc' }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleDayClick(date)}
                        className={`min-h-[90px] p-2 border-b border-r border-secondary-50 relative text-left transition-all ${
                          !currentMonth ? 'opacity-30' : ''
                        } ${isToday(date) ? 'bg-primary-50/50' : ''} ${isSelected(date) ? 'ring-2 ring-inset ring-primary-500' : ''}`}
                      >
                        <span className={`inline-flex items-center justify-center w-7 h-7 text-sm font-bold rounded-full transition-colors ${
                          isToday(date)
                            ? 'bg-primary-600 text-white'
                            : 'text-secondary-700 hover:bg-secondary-100'
                        }`}>
                          {date.getDate()}
                        </span>

                        <div className="mt-1 flex flex-col gap-0.5">
                          {dayTasks.slice(0, 2).map(t => (
                            <div
                              key={t._id}
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded truncate ${
                                t.completed ? 'bg-secondary-100 text-secondary-400 line-through' : PRIORITY_COLORS[t.priority]
                              }`}
                            >
                              {t.title}
                            </div>
                          ))}
                          {dayTasks.length > 2 && (
                            <div className="text-[10px] font-bold text-secondary-400 px-1">
                              +{dayTasks.length - 2} more
                            </div>
                          )}
                        </div>

                        {hasOverdue && (
                          <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-error rounded-full" />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-6 mt-4 px-2">
                {[
                  { label: 'High priority', dot: 'bg-error' },
                  { label: 'Medium', dot: 'bg-warning' },
                  { label: 'Low', dot: 'bg-info' },
                  { label: 'Today', dot: 'bg-primary-600' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-1.5 text-xs text-secondary-500 font-medium">
                    <div className={`w-2 h-2 rounded-full ${item.dot}`} />
                    {item.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Day Panel */}
            <AnimatePresence>
              {showDayPanel && selectedDate && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="w-full lg:w-72 flex-shrink-0"
                >
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden lg:sticky lg:top-8">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-secondary-100">
                      <div>
                        <p className="text-xs font-black text-secondary-400 uppercase tracking-wider">
                          {DAYS[selectedDate.getDay()]}
                        </p>
                        <h4 className="text-2xl font-bold text-secondary-900 leading-tight">
                          {selectedDate.getDate()} {MONTHS[selectedDate.getMonth()].slice(0, 3)}
                        </h4>
                      </div>
                      <button
                        onClick={() => setShowDayPanel(false)}
                        className="p-1.5 hover:bg-secondary-100 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4 text-secondary-400" />
                      </button>
                    </div>

                    <div className="p-4">
                      {selectedDateTasks.length === 0 ? (
                        <div className="text-center py-8">
                          <CalendarIcon className="w-8 h-8 text-secondary-200 mx-auto mb-2" />
                          <p className="text-sm text-secondary-400 font-medium">No tasks due</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {selectedDateTasks.map(task => (
                            <div
                              key={task._id}
                              className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                                task.completed ? 'bg-secondary-50 border-secondary-100 opacity-60' : 'bg-white border-secondary-200 hover:border-primary-200'
                              }`}
                            >
                              <button
                                onClick={() => toggleComplete(task)}
                                className={`mt-0.5 flex-shrink-0 transition-all ${task.completed ? 'text-success' : 'text-secondary-200 hover:text-primary-500'}`}
                              >
                                {task.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                              </button>
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm font-bold leading-snug ${task.completed ? 'line-through text-secondary-300' : 'text-secondary-900'}`}>
                                  {task.title}
                                </p>
                                <div className={`mt-1.5 inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${PRIORITY_COLORS[task.priority]}`}>
                                  <Flag className="w-2.5 h-2.5" />
                                  {task.priority}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          /* Upcoming View */
          <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-secondary-100">
              <h3 className="font-bold text-secondary-900">Upcoming Tasks</h3>
              <p className="text-xs text-secondary-400 mt-0.5">Sorted by due date, active tasks only.</p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
              </div>
            ) : upcomingTasks.length === 0 ? (
              <div className="text-center py-20">
                <CheckCircle2 className="w-12 h-12 text-success/30 mx-auto mb-3" />
                <h3 className="font-bold text-secondary-900">All caught up!</h3>
                <p className="text-secondary-500 text-sm mt-1">No upcoming tasks with due dates.</p>
              </div>
            ) : (
              <div className="divide-y divide-secondary-50">
                {upcomingTasks.map((task, idx) => {
                  const due = new Date(task.dueDate!);
                  const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  const isUrgent = diffDays <= 2;
                  const isSoon = diffDays <= 7;

                  return (
                    <motion.div
                      key={task._id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="flex items-center gap-4 px-6 py-4 hover:bg-secondary-50/50 transition-colors"
                    >
                      <button onClick={() => toggleComplete(task)} className={`flex-shrink-0 transition-all ${task.completed ? 'text-success' : 'text-secondary-200 hover:text-primary-500'}`}>
                        {task.completed ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-secondary-900 text-sm truncate">{task.title}</p>
                        {task.description && (
                          <p className="text-xs text-secondary-400 truncate mt-0.5">{task.description}</p>
                        )}
                      </div>

                      <div className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl ${
                        isUrgent ? 'bg-error/10 text-error' : isSoon ? 'bg-warning/10 text-warning' : 'bg-secondary-100 text-secondary-500'
                      }`}>
                        <Clock className="w-3.5 h-3.5" />
                        {diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : `${diffDays}d`}
                      </div>

                      <div className={`text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider ${PRIORITY_COLORS[task.priority]}`}>
                        {task.priority}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
