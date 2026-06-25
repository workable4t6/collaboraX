from pathlib import Path

O, C = "<div", "</motion.div>"
# use motion only for motion.div wrapper on cards
content = r'''import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Circle, Clock, Edit2, Trash2, Check, Bell } from 'lucide-react';
import type { BoardStatus, Task } from '../types';

interface TaskBoardProps {
  tasks: Task[];
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onCollaborate?: (task: Task) => void;
  onBoardStatusChange?: (taskId: string, status: BoardStatus) => void;
  getPriorityStyles: (priority: string) => { badge: string; border: string; icon: string };
  selectedTaskIds: string[];
  onSelectTask: (id: string) => void;
}

const COLUMNS: { id: BoardStatus; title: string; color: string }[] = [
  { id: 'todo', title: 'To Do', color: 'text-secondary-500' },
  { id: 'in_progress', title: 'In Progress', color: 'text-primary-600' },
  { id: 'review', title: 'Review', color: 'text-warning' },
  { id: 'done', title: 'Done', color: 'text-success' },
];

function resolveStatus(task: Task): BoardStatus {
  if (task.completed || task.boardStatus === 'done') return 'done';
  return task.boardStatus || 'todo';
}

export const TaskBoard: React.FC<TaskBoardProps> = ({
  tasks,
  onToggleComplete,
  onEdit,
  onDelete,
  onCollaborate,
  onBoardStatusChange,
  getPriorityStyles,
  selectedTaskIds,
  onSelectTask,
}) => {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<BoardStatus | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/task-id', taskId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(taskId);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDropTarget(null);
  };

  const handleDrop = (e: React.DragEvent, columnId: BoardStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/task-id');
    setDropTarget(null);
    setDraggingId(null);
    if (taskId && onBoardStatusChange) onBoardStatusChange(taskId, columnId);
  };

  return (
    __O__ className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {COLUMNS.map(column => {
        const columnTasks = tasks.filter(t => resolveStatus(t) === column.id);
        const isDropHighlight = dropTarget === column.id;

        return (
          __O__
            key={column.id}
            onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDropTarget(column.id); }}
            onDragLeave={() => setDropTarget(prev => (prev === column.id ? null : prev))}
            onDrop={e => handleDrop(e, column.id)}
            className={`flex flex-col gap-3 p-3 rounded-3xl min-h-[420px] border transition-colors ${
              isDropHighlight ? 'bg-primary-50/80 border-primary-300 border-dashed' : 'bg-secondary-50/50 border-secondary-100'
            }`}
          >
            __O__ className="flex items-center justify-between px-2 py-1">
              <h3 className={`font-bold text-sm ${column.color}`}>{column.title}</h3>
              <span className="px-2 py-0.5 bg-white border border-secondary-200 rounded-full text-[10px] font-black text-secondary-500">
                {columnTasks.length}
              </span>
            __C__
            __O__ className="flex flex-col gap-2 flex-1">
              {columnTasks.map(task => {
                const styles = getPriorityStyles(task.priority);
                const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed;
                return (
                  <motion.div
                    layout
                    key={task._id}
                    draggable={!!onBoardStatusChange}
                    onDragStart={e => handleDragStart(e, task._id)}
                    onDragEnd={handleDragEnd}
                    className={`bg-white p-3 rounded-2xl border-2 transition-all group relative cursor-grab active:cursor-grabbing ${
                      draggingId === task._id ? 'opacity-50' : ''
                    } ${selectedTaskIds.includes(task._id) ? 'border-primary-500 bg-primary-50/10' : 'border-transparent shadow-sm hover:shadow-md'}`}
                  >
                    __O__ className={`absolute top-2 left-2 ${selectedTaskIds.includes(task._id) ? 'opacity-100' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100'}`}>
                      <button type="button" onClick={e => { e.stopPropagation(); onSelectTask(task._id); }}
                        className={`w-4 h-4 rounded border flex items-center justify-center ${selectedTaskIds.includes(task._id) ? 'bg-primary-600 border-primary-600' : 'border-secondary-300'}`}>
                        {selectedTaskIds.includes(task._id) && <Check className="w-2.5 h-2.5 text-white" />}
                      </button>
                    __C__
                    __O__ className="pt-5">
                      __O__ className="flex items-start gap-2">
                        <button type="button" onClick={() => onToggleComplete(task)} className={`flex-shrink-0 ${task.completed ? 'text-success' : 'text-secondary-300 hover:text-primary-500'}`}>
                          {task.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                        </button>
                        <h4 className={`font-bold text-sm leading-tight flex-1 ${task.completed ? 'line-through text-secondary-400' : 'text-secondary-900'}`}>{task.title}</h4>
                      __C__
                      __O__ className="flex flex-wrap items-center gap-1.5 mt-2 pt-2 border-t border-secondary-50">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${styles.badge}`}>{task.priority}</span>
                        {task.dueDate && (
                          <span className={`flex items-center gap-0.5 text-[9px] font-bold ${isOverdue ? 'text-error' : 'text-secondary-400'}`}>
                            <Clock className="w-3 h-3" />
                            {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                        {task.reminderAt && <Bell className="w-3 h-3 text-primary-500" />}
                        __O__ className="flex-1" />
                        {onCollaborate && (
                          <button type="button" onClick={() => onCollaborate(task)} className="p-1 text-secondary-400 hover:text-primary-600 text-[10px] font-bold">Comments</button>
                        )}
                        <button type="button" onClick={() => onEdit(task)} className="p-1 text-secondary-400 hover:text-primary-600" aria-label="Edit"><Edit2 className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => onDelete(task._id)} className="p-1 text-secondary-400 hover:text-error" aria-label="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                      __C__
                    __C__
                  </motion.div>
                );
              })}
              {columnTasks.length === 0 && (
                __O__ className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-secondary-100 rounded-2xl text-center px-2">
                  <p className="text-[10px] text-secondary-400 font-medium">Drag a task here</p>
                __C__
              )}
            __C__
          __C__
        );
      })}
    __C__
  );
};
'''
content = content.replace('__O__', '<' + 'div').replace('__C__', '</' + 'motion.div' + '>')  # BUG
content = content.replace('</' + 'motion.div' + '>', '</' + 'div' + '>')
Path(r'e:\prijects\CollaboraX-final\src\components\TaskBoard.tsx').write_text(content, encoding='utf-8')
print('written')
