import React, { useState, useRef } from 'react';
import { X, Download, Paperclip, Send, CheckCircle2, FileText, Loader2, Eye, ThumbsDown, ThumbsUp, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from '../../context/ToastContext';
import type { Task, User } from '../../types';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getPriorityColor(p: string) {
  if (p === 'high') return 'bg-error/10 text-error';
  if (p === 'medium') return 'bg-warning/10 text-warning';
  return 'bg-info/10 text-info';
}

interface TaskDetailModalProps {
  task: Task;
  user: User;
  onClose: () => void;
  onTaskUpdated: (task: Task) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task, user, onClose, onTaskUpdated }) => {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isOwner = task.userId === user._id;
  const assignedId = typeof task.assignedTo === 'object' && task.assignedTo
    ? task.assignedTo._id
    : (task.assignedTo as string | null | undefined);
  const isAssignee = assignedId === user._id;
  const hasSubmission = !!task.submission?.submittedAt;

  // Submission form state (member view)
  const [subText, setSubText] = useState(task.submission?.text || '');
  const [subFile, setSubFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Rating state (admin view)
  const [rating, setRating] = useState<'bad' | 'good' | 'best' | null>(task.submission?.rating || null);
  const [ratingLoading, setRatingLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) { toast.error('File must be under 5 MB.'); return; }
    setSubFile(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subText.trim() && !subFile) { toast.error('Please write an answer or upload a file.'); return; }
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = { text: subText.trim() };
      if (subFile) {
        const base64 = await new Promise<string>((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res((reader.result as string).split(',')[1]);
          reader.onerror = rej;
          reader.readAsDataURL(subFile);
        });
        body.filename = subFile.name;
        body.mimeType = subFile.type;
        body.data = base64;
      }
      const resp = await fetch(`/api/tasks/${task._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      if (resp.ok) {
        const data = await resp.json();
        toast.success('Task submitted successfully!');
        onTaskUpdated(data.task);
        onClose();
      } else {
        const d = await resp.json().catch(() => ({}));
        toast.error(d.error || 'Failed to submit.');
      }
    } catch { toast.error('Failed to submit.'); }
    finally { setSubmitting(false); }
  };

  const handleRate = async (value: 'bad' | 'good' | 'best') => {
    setRatingLoading(true);
    try {
      const resp = await fetch(`/api/tasks/${task._id}/rate`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ rating: value }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setRating(value);
        onTaskUpdated(data.task);
        toast.success(`Rated as ${value === 'best' ? '⭐ Best' : value === 'good' ? '👍 Good' : '👎 Bad'}!`);
      } else {
        const d = await resp.json().catch(() => ({}));
        toast.error(d.error || 'Failed to rate.');
      }
    } catch { toast.error('Failed to rate.'); }
    finally { setRatingLoading(false); }
  };

  const assigneeName = typeof task.assignedTo === 'object' && task.assignedTo
    ? task.assignedTo.name
    : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-secondary-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-2xl border border-secondary-100 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-5 border-b border-secondary-100 flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-lg ${getPriorityColor(task.priority)}`}>
                {task.priority}
              </span>
              {task.completed && (
                <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-lg bg-success/10 text-success flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Completed
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-secondary-900">{task.title}</h2>
            {assigneeName && (
              <p className="text-xs text-secondary-500 mt-0.5">Assigned to <span className="font-bold text-secondary-700">{assigneeName}</span></p>
            )}
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-secondary-100 rounded-lg flex-shrink-0">
            <X className="w-5 h-5 text-secondary-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Task description */}
          {task.description && (
            <div>
              <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1.5">Description</p>
              <p className="text-sm text-secondary-700 leading-relaxed whitespace-pre-wrap">{task.description}</p>
            </div>
          )}

          {/* Due date */}
          {task.dueDate && (
            <div>
              <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1.5">Due Date</p>
              <p className="text-sm text-secondary-700">{new Date(task.dueDate).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
            </div>
          )}

          {/* Admin attachment */}
          {task.taskAttachment && (
            <div>
              <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-2">Attachment from Admin</p>
              <a
                href={`/api/tasks/${task._id}/attachment`}
                download={task.taskAttachment.filename}
                className="flex items-center gap-3 p-3 rounded-xl border border-primary-200 bg-primary-50 hover:bg-primary-100 transition-colors"
              >
                <FileText className="w-7 h-7 text-primary-600 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-primary-700 truncate">{task.taskAttachment.filename}</p>
                  <p className="text-[11px] text-primary-500">{formatFileSize(task.taskAttachment.size)}</p>
                </div>
                <Download className="w-4 h-4 text-primary-500 flex-shrink-0" />
              </a>
            </div>
          )}

          {/* ── ADMIN VIEW: Submission review + Rating ── */}
          {isOwner && hasSubmission && (
            <div className="space-y-4">
              <div className="bg-success/5 border border-success/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-success uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Submitted by {assigneeName}
                  </p>
                  {task.submission?.submittedAt && (
                    <p className="text-[11px] text-secondary-400">
                      {new Date(task.submission.submittedAt).toLocaleString()}
                    </p>
                  )}
                </div>

                {task.submission?.text && (
                  <div>
                    <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1.5">Submitted Answer</p>
                    <p className="text-sm text-secondary-700 whitespace-pre-wrap bg-white rounded-xl border border-secondary-100 p-3 leading-relaxed">
                      {task.submission.text}
                    </p>
                  </div>
                )}

                {task.submission?.filename && (
                  <div>
                    <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1.5">Submitted File</p>
                    <a
                      href={`/api/tasks/${task._id}/submission-file`}
                      download={task.submission.filename}
                      className="flex items-center gap-3 p-3 rounded-xl border border-secondary-200 bg-white hover:bg-secondary-50 transition-colors"
                    >
                      <FileText className="w-7 h-7 text-secondary-500 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-secondary-800 truncate">{task.submission.filename}</p>
                        {task.submission.size !== undefined && (
                          <p className="text-[11px] text-secondary-400">{formatFileSize(task.submission.size)}</p>
                        )}
                      </div>
                      <Download className="w-4 h-4 text-secondary-400 flex-shrink-0" />
                    </a>
                  </div>
                )}
              </div>

              {/* Rating section */}
              <div className="border border-secondary-200 rounded-xl p-4">
                <p className="text-xs font-bold text-secondary-500 uppercase tracking-wider mb-3">
                  Rate This Submission
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {([
                    { value: 'bad' as const, label: 'Bad', icon: ThumbsDown, active: 'bg-error text-white border-error shadow-lg shadow-error/20', inactive: 'border-secondary-200 text-secondary-500 hover:border-error hover:text-error hover:bg-error/5' },
                    { value: 'good' as const, label: 'Good', icon: ThumbsUp, active: 'bg-success text-white border-success shadow-lg shadow-success/20', inactive: 'border-secondary-200 text-secondary-500 hover:border-success hover:text-success hover:bg-success/5' },
                    { value: 'best' as const, label: 'Best', icon: Star, active: 'bg-warning text-white border-warning shadow-lg shadow-warning/20', inactive: 'border-secondary-200 text-secondary-500 hover:border-warning hover:text-warning hover:bg-warning/5' },
                  ]).map(({ value, label, icon: Icon, active, inactive }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleRate(value)}
                      disabled={ratingLoading}
                      className={`flex flex-col items-center gap-2 py-3 rounded-xl border-2 font-bold text-sm transition-all disabled:opacity-60 ${
                        rating === value ? active : inactive
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      {label}
                    </button>
                  ))}
                </div>
                {rating && (
                  <p className="text-[11px] text-secondary-400 text-center mt-2">
                    {rating === 'best' ? '⭐ Rated Best' : rating === 'good' ? '👍 Rated Good' : '👎 Rated Bad'}
                    {task.submission?.ratedAt && ` · ${new Date(task.submission.ratedAt).toLocaleDateString()}`}
                    <span className="ml-2 text-primary-500 cursor-pointer" onClick={() => {}}>· Click another to change</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {isOwner && !hasSubmission && (
            <div className="bg-secondary-50 border border-secondary-200 rounded-xl p-4 text-center text-sm text-secondary-400">
              No submission yet. Waiting for {assigneeName || 'the assigned member'} to submit.
            </div>
          )}

          {/* ── MEMBER VIEW: Already submitted ── */}
          {isAssignee && hasSubmission && !isOwner && (
            <div className="space-y-3">
              <div className="bg-success/5 border border-success/20 rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-success uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> You already submitted this task
                </p>
                {task.submission?.text && (
                  <div>
                    <p className="text-xs font-bold text-secondary-400 uppercase mb-1">Your answer</p>
                    <p className="text-sm text-secondary-700 whitespace-pre-wrap bg-white rounded-lg border border-secondary-100 p-3">
                      {task.submission.text}
                    </p>
                  </div>
                )}
                {task.submission?.filename && (
                  <p className="text-xs text-secondary-500 flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5" /> {task.submission.filename}
                  </p>
                )}
              </div>

              {/* Admin rating result */}
              {task.submission?.rating ? (
                <div className={`rounded-xl p-4 border-2 text-center ${
                  task.submission.rating === 'best' ? 'bg-warning/5 border-warning/30' :
                  task.submission.rating === 'good' ? 'bg-success/5 border-success/30' :
                  'bg-error/5 border-error/30'
                }`}>
                  <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1">Admin's Rating</p>
                  <p className={`text-2xl font-black ${
                    task.submission.rating === 'best' ? 'text-warning' :
                    task.submission.rating === 'good' ? 'text-success' : 'text-error'
                  }`}>
                    {task.submission.rating === 'best' ? '⭐ Best' :
                     task.submission.rating === 'good' ? '👍 Good' : '👎 Bad'}
                  </p>
                  {task.submission.ratedAt && (
                    <p className="text-[11px] text-secondary-400 mt-1">{new Date(task.submission.ratedAt).toLocaleDateString()}</p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl p-3 border border-dashed border-secondary-200 text-center text-xs text-secondary-400">
                  Waiting for admin to rate your submission…
                </div>
              )}
            </div>
          )}

          {/* ── MEMBER VIEW: Submit form ── */}
          {isAssignee && !hasSubmission && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1.5 block">
                  Your Answer (text)
                </label>
                <textarea
                  value={subText}
                  onChange={e => setSubText(e.target.value)}
                  placeholder="Type your answer here..."
                  rows={4}
                  className="w-full px-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10 resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1.5 block">
                  Upload File (optional, max 5 MB)
                </label>
                <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
                {subFile ? (
                  <div className="flex items-center gap-3 p-3 bg-primary-50 border border-primary-200 rounded-xl">
                    <FileText className="w-5 h-5 text-primary-600 flex-shrink-0" />
                    <p className="text-sm font-bold text-primary-700 flex-1 truncate">{subFile.name}</p>
                    <button type="button" onClick={() => setSubFile(null)} className="p-1 hover:bg-primary-100 rounded-lg">
                      <X className="w-4 h-4 text-primary-400" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 p-3 border-2 border-dashed border-secondary-200 rounded-xl text-sm text-secondary-400 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                  >
                    <Paperclip className="w-4 h-4" /> Attach a file
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || (!subText.trim() && !subFile)}
                className="w-full flex items-center justify-center gap-2 py-3 px-6 bg-success text-white font-bold rounded-xl hover:bg-success/90 disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                  : <><Send className="w-4 h-4" /> Submit &amp; Complete Task</>}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

/** Small button shown on a task row to open the detail modal */
export function TaskDetailButton({ task, user, onTaskUpdated }: { task: Task; user: User; onTaskUpdated: (t: Task) => void }) {
  const [open, setOpen] = useState(false);

  const assignedId = typeof task.assignedTo === 'object' && task.assignedTo
    ? task.assignedTo._id
    : (task.assignedTo as string | null | undefined);
  const isAssignee = assignedId === user._id;
  const isOwner = task.userId === user._id;

  const hasSubmission = !!task.submission?.submittedAt;

  if (!isAssignee && !isOwner) return null;

  const alreadyRated = !!task.submission?.rating;
  const label = isOwner && hasSubmission
    ? (alreadyRated ? `Rated: ${task.submission!.rating!.charAt(0).toUpperCase() + task.submission!.rating!.slice(1)}` : 'Review & Rate')
    : isAssignee && !hasSubmission
      ? 'Open Task'
      : isOwner
        ? 'Task Details'
        : isAssignee && hasSubmission
          ? 'View Rating'
          : null;

  if (!label) return null;

  return (
    <>
      <button
        type="button"
        onClick={e => { e.stopPropagation(); setOpen(true); }}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
          alreadyRated && task.submission?.rating === 'best' ? 'bg-warning/10 text-warning hover:bg-warning/20' :
          alreadyRated && task.submission?.rating === 'good' ? 'bg-success/10 text-success hover:bg-success/20' :
          alreadyRated && task.submission?.rating === 'bad'  ? 'bg-error/10 text-error hover:bg-error/20' :
          isOwner && hasSubmission ? 'bg-primary-50 text-primary-600 hover:bg-primary-100' :
          'bg-primary-50 text-primary-600 hover:bg-primary-100'
        }`}
      >
        {isOwner && hasSubmission ? <Eye className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        {label}
      </button>
      <AnimatePresence>
        {open && (
          <TaskDetailModal
            task={task}
            user={user}
            onClose={() => setOpen(false)}
            onTaskUpdated={t => { onTaskUpdated(t); setOpen(false); }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
