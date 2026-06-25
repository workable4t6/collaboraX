import React from 'react';
import { Calendar as CalendarIcon, Bell } from 'lucide-react';

interface TaskDateFieldsProps {
  dueDate: string;
  reminderAt: string;
  onDueDateChange: (value: string) => void;
  onReminderChange: (value: string) => void;
  size?: 'md' | 'sm';
}

export const TaskDateFields: React.FC<TaskDateFieldsProps> = ({
  dueDate,
  reminderAt,
  onDueDateChange,
  onReminderChange,
  size = 'md',
}) => {
  const inputClass =
    size === 'sm'
      ? 'flex-1 bg-transparent text-xs font-bold outline-none cursor-pointer min-w-0'
      : 'flex-1 bg-transparent text-sm font-bold outline-none cursor-pointer min-w-0';

  return (
    <div className="flex flex-wrap gap-4 w-full">
      <div className="flex-1 min-w-[160px]">
        <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Due date</label>
        <div className="flex items-center gap-2 px-3 py-2.5 bg-secondary-50 rounded-xl border border-secondary-100">
          <CalendarIcon className="w-4 h-4 text-secondary-400 flex-shrink-0" aria-hidden />
          <input
            type="date"
            value={dueDate}
            onChange={e => onDueDateChange(e.target.value)}
            className={inputClass}
            aria-label="Due date"
          />
        </div>
        <p className="text-[10px] text-secondary-400 mt-1">When this task should be finished</p>
      </div>
      <div className="flex-1 min-w-[160px]">
        <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Reminder</label>
        <div className="flex items-center gap-2 px-3 py-2.5 bg-secondary-50 rounded-xl border border-secondary-100">
          <Bell className="w-4 h-4 text-secondary-400 flex-shrink-0" aria-hidden />
          <input
            type="datetime-local"
            value={reminderAt}
            onChange={e => onReminderChange(e.target.value)}
            className={inputClass}
            aria-label="Reminder date and time"
          />
        </div>
        <p className="text-[10px] text-secondary-400 mt-1">Optional notification before it is due</p>
      </div>
    </div>
  );
};
