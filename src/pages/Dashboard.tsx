import React, { useState, useEffect } from 'react';
import { Plus, CheckCircle2, Clock, AlertCircle, TrendingUp, Users, ListTodo, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { Onboarding } from '../components/Onboarding';

interface DashboardProps { user: any; onLogout: () => void; }
interface DashStats {
  totalTasks: number; completedTasks: number; pendingTasks: number;
  overdueTasks: number; teamMembers: number;
  recentActivity: { _id: string; message: string; createdAt: string }[];
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [stats, setStats] = useState<DashStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats', { credentials: 'include' })
      .then(r => r.json()).then(d => setStats(d))
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  const progress = stats && stats.totalTasks > 0
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';

  const CARDS = stats ? [
    { label: 'Total Tasks', value: stats.totalTasks, icon: ListTodo, color: 'text-primary-600', bg: 'bg-primary-50' },
    { label: 'Completed', value: stats.completedTasks, icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Overdue', value: stats.overdueTasks, icon: AlertCircle, color: stats.overdueTasks > 0 ? 'text-error' : 'text-secondary-400', bg: stats.overdueTasks > 0 ? 'bg-error/10' : 'bg-secondary-50' },
    { label: 'Team Members', value: stats.teamMembers, icon: Users, color: 'text-info', bg: 'bg-info/10' },
  ] : [];

  const timeAgo = (d: string) => {
    const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (m < 1) return 'just now'; if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-secondary-900 tracking-tight">
              Good {greeting}, {user.name.split(' ')[0]}!
            </h2>
            <p className="text-secondary-500 mt-1 text-sm sm:text-base">
              {loading ? 'Loading your workspace...' : `You have ${stats?.pendingTasks ?? 0} pending tasks.`}
            </p>
          </div>
          <Link to="/tasks">
            <motion.button whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 shadow-lg shadow-primary-200 text-sm">
              <Plus className="w-5 h-5" /> New Task
            </motion.button>
          </Link>
        </div>

        <Onboarding user={user} />

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[1,2,3,4].map(i => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm animate-pulse">
                <div className="h-3 bg-secondary-100 rounded w-2/3 mb-4" /><div className="h-8 bg-secondary-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {CARDS.map((card, i) => {
              const Icon = card.icon;
              return (
                <motion.div key={card.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                  className="bg-white p-5 rounded-2xl border border-secondary-100 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-medium text-secondary-500">{card.label}</p>
                    <div className={`w-8 h-8 ${card.bg} rounded-xl flex items-center justify-center`}>
                      <Icon className={`w-4 h-4 ${card.color}`} />
                    </div>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-secondary-900">{card.value}</h3>
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-secondary-900">Overall Progress</h3>
                <p className="text-xs text-secondary-400 mt-0.5">Tasks completed this workspace</p>
              </div>
              <div className="flex items-center gap-1 text-sm font-bold text-primary-600">
                <TrendingUp className="w-4 h-4" />{progress}%
              </div>
            </div>
            <div className="h-3 bg-secondary-100 rounded-full overflow-hidden mb-3">
              <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full bg-primary-600 rounded-full" />
            </div>
            <div className="flex justify-between text-xs font-bold text-secondary-400">
              <span>{stats?.completedTasks ?? 0} done</span>
              <span>{stats?.pendingTasks ?? 0} remaining</span>
            </div>
            {stats && stats.overdueTasks > 0 && (
              <div className="mt-4 p-3 bg-error/10 border border-error/20 rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                <p className="text-sm font-bold text-error">{stats.overdueTasks} overdue task{stats.overdueTasks > 1 ? 's' : ''}.</p>
                <Link to="/tasks" className="ml-auto text-xs font-black text-error underline hover:no-underline">View</Link>
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm">
            <h3 className="font-bold text-secondary-900 mb-4">Quick Access</h3>
            <div className="space-y-2">
              {[
                { label: 'All tasks', to: '/tasks', icon: ListTodo, color: 'text-primary-600', bg: 'bg-primary-50' },
                { label: 'Team members', to: '/team', icon: Users, color: 'text-info', bg: 'bg-info/10' },
                { label: 'Private messages', to: '/chat', icon: MessageCircle, color: 'text-primary-600', bg: 'bg-primary-50' },
                { label: 'Calendar', to: '/calendar', icon: Clock, color: 'text-warning', bg: 'bg-warning/10' },
                { label: 'Settings', to: '/settings', icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10' },
              ].map(link => {
                const Icon = link.icon;
                return (
                  <Link key={link.to} to={link.to}>
                    <motion.div whileHover={{ x: 4 }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary-50 transition-colors group">
                      <div className={`w-8 h-8 ${link.bg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <Icon className={`w-4 h-4 ${link.color}`} />
                      </div>
                      <span className="text-sm font-bold text-secondary-700 group-hover:text-secondary-900">{link.label}</span>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-secondary-100 flex items-center justify-between">
            <h3 className="font-bold text-secondary-900">Recent Activity</h3>
            <Link to="/tasks" className="text-sm text-primary-600 font-bold hover:underline">View tasks</Link>
          </div>
          {loading ? (
            [1,2,3].map(i => (
              <div key={i} className="p-5 flex items-center gap-4 animate-pulse border-b border-secondary-50 last:border-0">
                <div className="w-10 h-10 bg-secondary-100 rounded-xl flex-shrink-0" />
                <div className="flex-1"><div className="h-3 bg-secondary-100 rounded w-3/4 mb-2" /><div className="h-2 bg-secondary-50 rounded w-1/3" /></div>
              </div>
            ))
          ) : !stats?.recentActivity?.length ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-secondary-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-secondary-200" />
              </div>
              <h4 className="font-bold text-secondary-900">No activity yet</h4>
              <p className="text-secondary-500 text-sm mt-1">Start by creating your first task.</p>
              <Link to="/tasks" className="mt-4 inline-block text-primary-600 font-bold text-sm hover:underline">Create a task →</Link>
            </div>
          ) : stats.recentActivity.map((item, i) => (
            <motion.div key={item._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="p-5 flex items-center gap-4 hover:bg-secondary-50/50 border-b border-secondary-50 last:border-0 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5 text-primary-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-secondary-900 truncate">{item.message}</p>
                <p className="text-xs text-secondary-500 mt-0.5">{timeAgo(item.createdAt)}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};
