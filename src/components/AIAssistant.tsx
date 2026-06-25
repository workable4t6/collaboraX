import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, X, Send, Loader2, Lightbulb, ChevronDown, ChevronUp, Clock, AlertCircle, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Task {
  _id: string; title: string; completed: boolean;
  priority: 'low' | 'medium' | 'high'; dueDate?: string;
}

interface Suggestion { taskId: string; title: string; currentPriority: string; suggestedPriority: 'low' | 'medium' | 'high'; reason: string; }

interface TaskTracking {
  progress: { total: number; completed: number; pending: number; overdue: number; completionRate: number };
  delayed: { taskId: string; title: string; dueDate?: string; daysLate: number; priority: string; boardStatus?: string }[];
  pending: { taskId: string; title: string; dueDate?: string | null; priority: string; boardStatus?: string; hasReminder: boolean }[];
  upcomingReminders: { taskId: string; title: string; reminderAt: string }[];
  history: { type: string; taskId?: string; title?: string; message?: string; at: string }[];
  trackedAt: string;
}

interface AIResponse {
  summary: string;
  suggestions: Suggestion[];
  tips: string[];
  tracking?: TaskTracking;
}

interface AIAssistantProps {
  tasks: Task[];
  onApplySuggestion?: (taskId: string, priority: 'low' | 'medium' | 'high') => void;
}

function formatTrackTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function historyLabel(entry: TaskTracking['history'][0]) {
  if (entry.type === 'created') return `Created "${entry.title}"`;
  if (entry.type === 'updated') return `Updated "${entry.title}"`;
  if (entry.type === 'completed') return `Completed "${entry.title}"`;
  if (entry.type === 'overdue') return entry.message || `Overdue: "${entry.title}"`;
  return entry.message || entry.title || 'Activity';
}

function TrackingPanel({ tracking }: { tracking: TaskTracking }) {
  const { progress, delayed, pending, upcomingReminders, history } = tracking;

  return (
    <div className="space-y-4 pb-4 mb-4 border-b border-secondary-100">
      <div>
        <h4 className="text-xs font-black text-secondary-500 uppercase tracking-wider mb-3">Task Progress</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Total', value: progress.total },
            { label: 'Done', value: progress.completed },
            { label: 'Pending', value: progress.pending },
            { label: 'Overdue', value: progress.overdue, warn: progress.overdue > 0 },
          ].map(item => (
            <div key={item.label} className={`p-2.5 rounded-xl text-center ${item.warn ? 'bg-error/10 border border-error/20' : 'bg-secondary-50 border border-secondary-100'}`}>
              <p className={`text-lg font-black ${item.warn ? 'text-error' : 'text-secondary-900'}`}>{item.value}</p>
              <p className="text-[10px] font-bold text-secondary-500 uppercase">{item.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 h-2 bg-secondary-100 rounded-full overflow-hidden">
          <div className="h-full bg-primary-600 rounded-full transition-all" style={{ width: `${progress.completionRate}%` }} />
        </div>
        <p className="text-[10px] text-secondary-400 mt-1">{progress.completionRate}% completion rate</p>
      </div>

      {delayed.length > 0 && (
        <div>
          <h4 className="text-xs font-black text-secondary-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-error" /> Delayed / Overdue
          </h4>
          <div className="space-y-2">
            {delayed.map(d => (
              <div key={d.taskId} className="flex items-center justify-between p-3 bg-error/5 border border-error/15 rounded-xl">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-secondary-900 truncate">{d.title}</p>
                  <p className="text-xs text-error font-medium">{d.daysLate} day{d.daysLate !== 1 ? 's' : ''} late</p>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded uppercase bg-error/10 text-error">{d.priority}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {pending.length > 0 && (
        <div>
          <h4 className="text-xs font-black text-secondary-500 uppercase tracking-wider mb-3">Pending Tasks ({pending.length})</h4>
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {pending.slice(0, 6).map(p => (
              <div key={p.taskId} className="flex items-center justify-between p-2.5 bg-secondary-50 rounded-lg text-xs">
                <span className="font-medium text-secondary-800 truncate flex-1">{p.title}</span>
                {p.hasReminder && <Clock className="w-3 h-3 text-primary-500 flex-shrink-0 ml-2" />}
              </div>
            ))}
            {pending.length > 6 && <p className="text-[10px] text-secondary-400">+{pending.length - 6} more</p>}
          </div>
        </div>
      )}

      {upcomingReminders.length > 0 && (
        <div>
          <h4 className="text-xs font-black text-secondary-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-primary-500" /> Upcoming Reminders
          </h4>
          <div className="space-y-1.5">
            {upcomingReminders.slice(0, 4).map(r => (
              <div key={r.taskId} className="p-2.5 bg-primary-50 border border-primary-100 rounded-lg text-xs">
                <p className="font-bold text-secondary-900">{r.title}</p>
                <p className="text-primary-600 mt-0.5">{formatTrackTime(r.reminderAt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <h4 className="text-xs font-black text-secondary-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-secondary-400" /> Task History
          </h4>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {history.slice(0, 8).map((h, i) => (
              <div key={`${h.type}-${h.at}-${i}`} className="flex items-start gap-2 p-2 bg-secondary-50 rounded-lg text-xs">
                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded flex-shrink-0 ${
                  h.type === 'overdue' ? 'bg-error/10 text-error'
                    : h.type === 'completed' ? 'bg-success/10 text-success'
                    : h.type === 'notification' ? 'bg-primary-50 text-primary-600'
                    : 'bg-secondary-200 text-secondary-600'
                }`}>{h.type}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-secondary-700 leading-snug">{historyLabel(h)}</p>
                  <p className="text-[10px] text-secondary-400 mt-0.5">{formatTrackTime(h.at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[10px] text-secondary-400">Tracked at {formatTrackTime(tracking.trackedAt)} · Reminders & overdue alerts sent automatically</p>
    </div>
  );
}

export const AIAssistant: React.FC<AIAssistantProps> = ({ tasks, onApplySuggestion }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [tracking, setTracking] = useState<TaskTracking | null>(null);
  const [result, setResult] = useState<AIResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());

  const fetchTracking = useCallback(async () => {
    setTrackingLoading(true);
    try {
      const res = await fetch('/api/ai/track', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setTracking(data.tracking);
      }
    } catch {
      // silent — tracking is supplementary
    } finally {
      setTrackingLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) fetchTracking();
  }, [open, fetchTracking]);

  const analyze = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ tasks }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI analysis failed');
      setResult(data);
      if (data.tracking) setTracking(data.tracking);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = (s: Suggestion) => {
    onApplySuggestion?.(s.taskId, s.suggestedPriority);
    setApplied(prev => new Set([...prev, s.taskId]));
  };

  const activeTasks = tasks.filter(t => !t.completed);
  const displayTracking = result?.tracking || tracking;

  return (
    <div className="mb-6">
      <div
        className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-5 cursor-pointer select-none shadow-lg shadow-primary-200"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">AI Task Assistant</p>
              <p className="text-primary-200 text-xs">Smart prioritization & productivity tips</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black bg-white/20 text-white px-2 py-0.5 rounded-full">Powered by Gemini</span>
            {open ? <ChevronUp className="w-4 h-4 text-white" /> : <ChevronDown className="w-4 h-4 text-white" />}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white border border-secondary-100 border-t-0 rounded-b-2xl shadow-sm p-5">
              {trackingLoading && !displayTracking && (
                <div className="flex items-center justify-center py-4 gap-2">
                  <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                  <p className="text-xs text-secondary-500">Loading task tracking...</p>
                </div>
              )}

              {displayTracking && <TrackingPanel tracking={displayTracking} />}

              {!result && !loading && (
                <div className="text-center py-4">
                  <Lightbulb className="w-10 h-10 text-primary-300 mx-auto mb-3" />
                  <p className="text-secondary-600 text-sm mb-4 font-medium">
                    Analyze your {activeTasks.length} active task{activeTasks.length !== 1 ? 's' : ''} for smart prioritization suggestions.
                  </p>
                  <button
                    onClick={analyze}
                    disabled={activeTasks.length === 0}
                    className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-all shadow-md shadow-primary-200 mx-auto disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    Analyze My Tasks
                  </button>
                  {activeTasks.length === 0 && <p className="text-xs text-secondary-400 mt-2">Create some tasks first.</p>}
                </div>
              )}

              {loading && (
                <div className="flex flex-col items-center py-8 gap-3">
                  <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
                  <p className="text-sm font-medium text-secondary-500">Gemini is analyzing your tasks...</p>
                </div>
              )}

              {error && (
                <div className="p-4 bg-error/10 border border-error/20 rounded-xl flex items-start gap-2">
                  <X className="w-4 h-4 text-error flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-error">Analysis failed</p>
                    <p className="text-xs text-error/70 mt-0.5">{error}</p>
                    <button onClick={analyze} className="text-xs font-bold text-error underline mt-1">Try again</button>
                  </div>
                </div>
              )}

              {result && (
                <div className="space-y-5">
                  <div className="p-4 bg-primary-50 border border-primary-100 rounded-xl">
                    <p className="text-sm text-primary-800 font-medium leading-relaxed">{result.summary}</p>
                  </div>

                  {result.suggestions?.length > 0 && (
                    <div>
                      <h4 className="text-xs font-black text-secondary-500 uppercase tracking-wider mb-3">Priority Suggestions</h4>
                      <div className="space-y-2">
                        {result.suggestions.map(s => {
                          const isApplied = applied.has(s.taskId);
                          const PCOLOR: Record<string, string> = { high: 'text-error bg-error/10', medium: 'text-warning bg-warning/10', low: 'text-info bg-info/10' };
                          return (
                            <div key={s.taskId} className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${isApplied ? 'bg-success/5 border-success/20' : 'bg-secondary-50 border-secondary-100'}`}>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-secondary-900 truncate">{s.title}</p>
                                <p className="text-xs text-secondary-500 mt-0.5">{s.reason}</p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${PCOLOR[s.currentPriority]}`}>{s.currentPriority}</span>
                                  <span className="text-secondary-300 text-xs">→</span>
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${PCOLOR[s.suggestedPriority]}`}>{s.suggestedPriority}</span>
                                </div>
                              </div>
                              <button
                                onClick={() => handleApply(s)}
                                disabled={isApplied || s.currentPriority === s.suggestedPriority}
                                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all flex-shrink-0 ${isApplied ? 'bg-success/10 text-success' : 'bg-primary-600 text-white hover:bg-primary-700'} disabled:opacity-50`}
                              >
                                {isApplied ? '✓ Applied' : 'Apply'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {result.tips?.length > 0 && (
                    <div>
                      <h4 className="text-xs font-black text-secondary-500 uppercase tracking-wider mb-3">Productivity Tips</h4>
                      <div className="space-y-2">
                        {result.tips.map((tip, i) => (
                          <div key={i} className="flex items-start gap-2.5 p-3 bg-secondary-50 rounded-xl">
                            <Lightbulb className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-secondary-700">{tip}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => { analyze(); fetchTracking(); }}
                    className="flex items-center gap-2 text-xs font-bold text-primary-600 hover:text-primary-700"
                  >
                    <Send className="w-3 h-3" /> Re-analyze
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
