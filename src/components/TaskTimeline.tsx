import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Flag, Clock, CheckCircle2 } from 'lucide-react';

interface Task {
  _id: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  boardStatus?: string;
}

interface TaskTimelineProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

const PRIORITY_COLOR: Record<string, string> = {
  high: 'border-error bg-error/5',
  medium: 'border-warning bg-warning/5',
  low: 'border-info bg-info/5',
};

export const TaskTimeline: React.FC<TaskTimelineProps> = ({ tasks, onTaskClick }) => {
  const grouped = useMemo(() => {
    const withDue = tasks.filter(t => t.dueDate).sort(
      (a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
    );
    const noDue = tasks.filter(t => !t.dueDate);
    const buckets: Record<string, Task[]> = {};
    withDue.forEach(t => {
      const key = new Date(t.dueDate!).toLocaleDateString(undefined, {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
      });
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(t);
    });
    return { buckets, noDue };
  }, [tasks]);

  if (tasks.length === 0) {
    return (
      <div className="text-center py-16 text-secondary-400">
        <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium">No tasks for timeline view</p>
      </div>
    );
  }

  return (
    <div className="relative pl-8">
      <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-secondary-200" />
      {(Object.entries(grouped.buckets) as [string, Task[]][]).map(([date, dayTasks]) => (
        <div key={date} className="mb-10">
          <div className="flex items-center gap-3 mb-4 -ml-8">
            <div className="w-6 h-6 rounded-full bg-primary-600 border-4 border-white shadow z-10" />
            <h4 className="font-bold text-secondary-900">{date}</h4>
          </div>
          <div className="space-y-3 ml-2">
            {dayTasks.map(task => (
              <motion.button
                key={task._id}
                layout
                onClick={() => onTaskClick(task)}
                className={`w-full text-left p-4 rounded-2xl border-l-4 border bg-white shadow-sm hover:shadow-md transition-all ${PRIORITY_COLOR[task.priority] || 'border-secondary-200'}`}
              >
                <motion.div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`font-bold text-sm ${task.completed ? 'line-through text-secondary-400' : 'text-secondary-900'}`}>
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-lg bg-secondary-100 text-secondary-600">
                        {task.priority}
                      </span>
                      {task.boardStatus && (
                        <span className="text-[10px] font-bold text-secondary-500 capitalize">
                          {task.boardStatus.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                  {task.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                  ) : (
                    <Flag className="w-5 h-5 text-secondary-300 flex-shrink-0" />
                  )}
                </motion.div>
              </motion.button>
            ))}
          </div>
        </div>
      ))}
      {grouped.noDue.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4 -ml-8">
            <motion.div className="w-6 h-6 rounded-full bg-secondary-300 border-4 border-white shadow z-10" />
            <h4 className="font-bold text-secondary-500">No due date</h4>
          </div>
          <div className="space-y-3 ml-2">
            {grouped.noDue.map(task => (
              <motion.button
                key={task._id}
                onClick={() => onTaskClick(task)}
                className="w-full text-left p-4 rounded-2xl border border-secondary-100 bg-white hover:shadow-md transition-all"
              >
                <p className={`font-bold text-sm ${task.completed ? 'line-through text-secondary-400' : ''}`}>{task.title}</p>
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
