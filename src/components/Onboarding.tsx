import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Circle, X, Users, ListTodo, User, ChevronRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

interface OnboardingProps { user: any; }

const STEPS = [
  { id: 'profile', icon: User, label: 'Complete your profile', desc: 'Add your name and email in Settings', link: '/settings', linkLabel: 'Go to Settings' },
  { id: 'task', icon: ListTodo, label: 'Create your first task', desc: 'Head to Tasks and add something to do', link: '/tasks', linkLabel: 'Create a Task' },
  { id: 'team', icon: Users, label: 'Invite a team member', desc: 'Collaborate by inviting someone to your workspace', link: '/team', linkLabel: 'Invite Someone' },
];

export const Onboarding: React.FC<OnboardingProps> = ({ user }) => {
  const storageKey = `collaborax_onboarding_${user?._id}`;
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(storageKey + '_dismissed') === '1');
  const [completed, setCompleted] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey + '_done') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem(storageKey + '_done', JSON.stringify(completed));
  }, [completed]);

  const toggle = (id: string) => {
    setCompleted(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const dismiss = () => {
    setDismissed(true);
    localStorage.setItem(storageKey + '_dismissed', '1');
  };

  const allDone = completed.length === STEPS.length;
  const progress = Math.round((completed.length / STEPS.length) * 100);

  if (dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="mb-8 bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-secondary-100 bg-gradient-to-r from-primary-50 to-white">
          <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5 text-primary-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-secondary-900 text-sm">
              {allDone ? '🎉 You\'re all set!' : `Welcome, ${user?.name?.split(' ')[0]}! Let's get you started.`}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 h-1.5 bg-secondary-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full bg-primary-600 rounded-full"
                />
              </div>
              <span className="text-[10px] font-black text-secondary-400">{completed.length}/{STEPS.length}</span>
            </div>
          </div>
          <button onClick={dismiss} className="p-1.5 hover:bg-secondary-100 rounded-lg transition-colors flex-shrink-0">
            <X className="w-4 h-4 text-secondary-400" />
          </button>
        </div>

        {/* Steps */}
        <div className="divide-y divide-secondary-50">
          {STEPS.map((step) => {
            const done = completed.includes(step.id);
            const Icon = step.icon;
            return (
              <div key={step.id} className={`flex items-center gap-4 px-6 py-4 transition-colors ${done ? 'opacity-60' : 'hover:bg-secondary-50/50'}`}>
                <button
                  onClick={() => toggle(step.id)}
                  className={`flex-shrink-0 transition-all ${done ? 'text-success' : 'text-secondary-200 hover:text-primary-400'}`}
                >
                  {done ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                </button>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${done ? 'bg-success/10' : 'bg-primary-50'}`}>
                  <Icon className={`w-4 h-4 ${done ? 'text-success' : 'text-primary-600'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-bold ${done ? 'line-through text-secondary-400' : 'text-secondary-900'}`}>{step.label}</p>
                  <p className="text-xs text-secondary-400 mt-0.5">{step.desc}</p>
                </div>
                {!done && (
                  <Link to={step.link} className="flex items-center gap-1 text-xs font-bold text-primary-600 hover:text-primary-700 whitespace-nowrap flex-shrink-0">
                    {step.linkLabel} <ChevronRight className="w-3 h-3" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {allDone && (
          <div className="px-6 py-4 bg-success/5 border-t border-success/10 flex items-center justify-between">
            <p className="text-sm font-bold text-success">All steps completed! You're ready to collaborate.</p>
            <button onClick={dismiss} className="text-xs font-bold text-success/70 hover:text-success underline">Dismiss</button>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
