import React, { useState, useEffect, useRef } from 'react';
import { TrendingUp, CheckCircle2, AlertCircle, Clock, BarChart3, PieChart, Activity, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardLayout } from '../components/DashboardLayout';

interface AnalyticsProps { user: any; onLogout: () => void; }

export const Analytics: React.FC<AnalyticsProps> = ({ user, onLogout }) => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const completionRef = useRef<HTMLCanvasElement>(null);
  const priorityRef = useRef<HTMLCanvasElement>(null);
  const weeklyRef = useRef<HTMLCanvasElement>(null);
  const chartsLoaded = useRef(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/tasks', { credentials: 'include' }).then(r => r.json()),
      fetch('/api/team', { credentials: 'include' }).then(r => r.json()),
    ]).then(([t, m]) => {
      setTasks(t.tasks || []);
      setMembers(m.members || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading || chartsLoaded.current) return;
    chartsLoaded.current = true;

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js';
    script.onload = () => drawCharts();
    document.head.appendChild(script);
  }, [loading, tasks]);

  const drawCharts = () => {
    const Chart = (window as any).Chart;
    if (!Chart) return;
    Chart.defaults.font.family = 'Inter, sans-serif';

    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.filter(t => !t.completed).length;
    const now = new Date();
    const overdue = tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < now).length;

    // Completion donut
    if (completionRef.current) {
      new Chart(completionRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Completed', 'Pending', 'Overdue'],
          datasets: [{ data: [completed, Math.max(0, pending - overdue), overdue], backgroundColor: ['#10b981', '#6366f1', '#ef4444'], borderWidth: 0, hoverOffset: 6 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, cutout: '72%' }
      });
    }

    // Priority bar
    const high = tasks.filter(t => t.priority === 'high').length;
    const medium = tasks.filter(t => t.priority === 'medium').length;
    const low = tasks.filter(t => t.priority === 'low').length;
    if (priorityRef.current) {
      new Chart(priorityRef.current, {
        type: 'bar',
        data: {
          labels: ['High', 'Medium', 'Low'],
          datasets: [{ label: 'Tasks', data: [high, medium, low], backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6'], borderRadius: 8, borderSkipped: false }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: '#f1f5f9' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } }
        }
      });
    }

    // Weekly activity — tasks created per day last 7 days
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      return d;
    });
    const dayLabels = days.map(d => d.toLocaleDateString('en', { weekday: 'short' }));
    const dayCounts = days.map(d => {
      const key = d.toDateString();
      return tasks.filter(t => new Date(t.createdAt).toDateString() === key).length;
    });
    const completedCounts = days.map(d => {
      const key = d.toDateString();
      return tasks.filter(t => t.completed && new Date(t.createdAt).toDateString() === key).length;
    });

    if (weeklyRef.current) {
      new Chart(weeklyRef.current, {
        type: 'line',
        data: {
          labels: dayLabels,
          datasets: [
            { label: 'Created', data: dayCounts, borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,0.08)', fill: true, tension: 0.4, pointBackgroundColor: '#6366f1', pointRadius: 5 },
            { label: 'Completed', data: completedCounts, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.08)', fill: true, tension: 0.4, pointBackgroundColor: '#10b981', pointRadius: 5, borderDash: [5, 3] }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: '#f1f5f9' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } }
        }
      });
    }
  };

  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const overdue = tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const STATS = [
    { label: 'Total Tasks', value: total, icon: BarChart3, color: 'text-primary-600', bg: 'bg-primary-50' },
    { label: 'Completion Rate', value: `${completionRate}%`, icon: TrendingUp, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Overdue Tasks', value: overdue, icon: AlertCircle, color: overdue > 0 ? 'text-error' : 'text-secondary-400', bg: overdue > 0 ? 'bg-error/10' : 'bg-secondary-50' },
    { label: 'Team Members', value: members.length, icon: Users, color: 'text-info', bg: 'bg-info/10' },
  ];

  const topMember = members[0];

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-secondary-900 tracking-tight">Analytics</h2>
          <p className="text-secondary-500 mt-1">Productivity insights and team performance overview.</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[1,2,3,4].map(i => <div key={i} className="bg-white p-6 rounded-2xl border border-secondary-100 animate-pulse h-28" />)}
          </div>
        ) : (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {STATS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                    className="bg-white p-5 rounded-2xl border border-secondary-100 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-medium text-secondary-500">{s.label}</p>
                      <div className={`w-8 h-8 ${s.bg} rounded-xl flex items-center justify-center`}><Icon className={`w-4 h-4 ${s.color}`} /></div>
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-secondary-900">{s.value}</p>
                  </motion.div>
                );
              })}
            </div>

            {/* Charts row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Donut */}
              <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm">
                <h3 className="font-bold text-secondary-900 mb-1">Task Completion</h3>
                <p className="text-xs text-secondary-400 mb-5">Completed vs pending vs overdue</p>
                <div style={{ position: 'relative', height: '180px' }}>
                  <canvas ref={completionRef} role="img" aria-label={`Donut chart: ${completed} completed, ${tasks.filter(t=>!t.completed).length} pending, ${overdue} overdue`}></canvas>
                </div>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {[['#10b981','Completed',completed],['#6366f1','Pending',tasks.filter(t=>!t.completed).length],['#ef4444','Overdue',overdue]].map(([c,l,v])=>(
                    <div key={String(l)} className="flex items-center gap-1.5 text-xs text-secondary-500">
                      <span style={{width:10,height:10,borderRadius:2,background:String(c),display:'inline-block'}}></span>
                      {String(l)} ({String(v)})
                    </div>
                  ))}
                </div>
              </div>

              {/* Priority bar */}
              <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm">
                <h3 className="font-bold text-secondary-900 mb-1">Priority Breakdown</h3>
                <p className="text-xs text-secondary-400 mb-5">Tasks by priority level</p>
                <div style={{ position: 'relative', height: '180px' }}>
                  <canvas ref={priorityRef} role="img" aria-label="Bar chart of tasks by priority: high, medium, low"></canvas>
                </div>
                <div className="flex justify-center gap-4 mt-4">
                  {[['#ef4444','High'],['#f59e0b','Medium'],['#3b82f6','Low']].map(([c,l])=>(
                    <div key={String(l)} className="flex items-center gap-1.5 text-xs text-secondary-500">
                      <span style={{width:10,height:10,borderRadius:2,background:String(c),display:'inline-block'}}></span>{String(l)}
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick stats */}
              <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm flex flex-col gap-4">
                <h3 className="font-bold text-secondary-900">Quick Stats</h3>
                {[
                  { label: 'Completion rate', value: `${completionRate}%`, color: 'bg-success', pct: completionRate },
                  { label: 'High priority', value: `${tasks.filter(t=>t.priority==='high').length} tasks`, color: 'bg-error', pct: total > 0 ? Math.round(tasks.filter(t=>t.priority==='high').length/total*100) : 0 },
                  { label: 'With due dates', value: `${tasks.filter(t=>t.dueDate).length} tasks`, color: 'bg-info', pct: total > 0 ? Math.round(tasks.filter(t=>t.dueDate).length/total*100) : 0 },
                  { label: 'With reminders', value: `${tasks.filter(t=>t.reminderAt).length} tasks`, color: 'bg-warning', pct: total > 0 ? Math.round(tasks.filter(t=>t.reminderAt).length/total*100) : 0 },
                ].map(s => (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-secondary-500 font-medium">{s.label}</span>
                      <span className="font-bold text-secondary-900">{s.value}</span>
                    </div>
                    <div className="h-1.5 bg-secondary-100 rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${s.pct}%` }} transition={{ duration: 0.8, delay: 0.3 }}
                        className={`h-full ${s.color} rounded-full`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly chart */}
            <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm mb-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-bold text-secondary-900">7-Day Activity</h3>
                  <p className="text-xs text-secondary-400 mt-0.5">Tasks created and completed per day</p>
                </div>
                <div className="flex gap-4">
                  {[['#6366f1','Created'],['#10b981','Completed']].map(([c,l])=>(
                    <div key={String(l)} className="flex items-center gap-1.5 text-xs text-secondary-500">
                      <span style={{width:10,height:10,borderRadius:2,background:String(c),display:'inline-block'}}></span>{String(l)}
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ position: 'relative', height: '200px' }}>
                <canvas ref={weeklyRef} role="img" aria-label="Line chart showing tasks created and completed over the last 7 days"></canvas>
              </div>
            </div>

            {/* Team + Recent */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-secondary-100">
                  <h3 className="font-bold text-secondary-900">Team Overview</h3>
                </div>
                {members.length === 0 ? (
                  <div className="p-10 text-center text-secondary-400 text-sm">No team members yet.</div>
                ) : (
                  <div className="divide-y divide-secondary-50">
                    {members.slice(0, 6).map((m, i) => {
                      const initials = m.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
                      const colors = ['bg-primary-100 text-primary-700', 'bg-success/10 text-success', 'bg-warning/10 text-warning', 'bg-error/10 text-error', 'bg-info/10 text-info'];
                      return (
                        <div key={m._id} className="flex items-center gap-3 px-6 py-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${colors[i % colors.length]}`}>{initials}</div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-secondary-900 truncate">{m.name}</p>
                            <p className="text-xs text-secondary-400 truncate">{m.email}</p>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m.role === 'admin' ? 'bg-error/10 text-error' : m.role === 'manager' ? 'bg-warning/10 text-warning' : 'bg-info/10 text-info'}`}>{m.role}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-secondary-100">
                  <h3 className="font-bold text-secondary-900">Task Health</h3>
                </div>
                <div className="p-6 space-y-4">
                  {[
                    { label: 'Tasks completed on time', value: tasks.filter(t => t.completed && (!t.dueDate || new Date(t.createdAt) <= new Date(t.dueDate))).length, max: total, color: 'bg-success' },
                    { label: 'Tasks without due dates', value: tasks.filter(t => !t.dueDate).length, max: total, color: 'bg-warning' },
                    { label: 'High priority incomplete', value: tasks.filter(t => t.priority === 'high' && !t.completed).length, max: total, color: 'bg-error' },
                    { label: 'Tasks with reminders set', value: tasks.filter(t => t.reminderAt).length, max: total, color: 'bg-primary-500' },
                  ].map(item => (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-secondary-600 font-medium">{item.label}</span>
                        <span className="font-bold text-secondary-900">{item.value}</span>
                      </div>
                      <div className="h-2 bg-secondary-100 rounded-full overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: item.max > 0 ? `${Math.round(item.value/item.max*100)}%` : '0%' }}
                          transition={{ duration: 0.8, delay: 0.2 }} className={`h-full ${item.color} rounded-full`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
