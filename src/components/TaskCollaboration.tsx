import React, { useState, useEffect } from 'react';
import { MessageSquare, Paperclip, Send, Download, Trash2, X, Loader2, FileText, Image as ImageIcon, Bell } from 'lucide-react';
import { motion } from 'motion/react';
import { useToast } from '../context/ToastContext';
import {
  TASK_FILE_ACCEPT,
  TASK_FILE_FORMATS_LABEL,
  validateTaskFile,
  formatFileSize,
} from '../lib/fileUpload';

interface TaskCollaborationProps {
  taskId: string;
  taskTitle: string;
  currentUserId: string;
  onClose: () => void;
}

interface TaskFileRecord {
  _id: string;
  filename: string;
  mimeType: string;
  size: number;
  createdAt: string;
  userId?: { _id: string; name?: string } | string;
}

function timeAgo(d: string) {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

function getUploaderName(userId: TaskFileRecord['userId']) {
  if (!userId) return 'Unknown';
  if (typeof userId === 'object') return userId.name || 'User';
  return 'User';
}

function getUploaderId(userId: TaskFileRecord['userId']) {
  if (!userId) return '';
  return typeof userId === 'object' ? userId._id : userId;
}

function isImageFile(mime: string, filename: string) {
  if (mime.startsWith('image/')) return true;
  return /\.(jpe?g|png|gif|webp|svg)$/i.test(filename);
}

export const TaskCollaboration: React.FC<TaskCollaborationProps> = ({
  taskId,
  taskTitle,
  currentUserId,
  onClose,
}) => {
  const toast = useToast();
  const [tab, setTab] = useState<'comments' | 'files'>('comments');
  const [comments, setComments] = useState<any[]>([]);
  const [files, setFiles] = useState<TaskFileRecord[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    try {
      const [cRes, fRes] = await Promise.all([
        fetch(`/api/tasks/${taskId}/comments`, { credentials: 'include' }),
        fetch(`/api/tasks/${taskId}/files`, { credentials: 'include' }),
      ]);
      if (cRes.ok) setComments((await cRes.json()).comments || []);
      if (fRes.ok) setFiles((await fRes.json()).files || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [taskId]);

  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ text: commentText }),
      });
      if (res.ok) {
        const d = await res.json();
        setComments(prev => [...prev, d.comment]);
        setCommentText('');
        toast.success('Comment added. Team members were notified.');
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || 'Failed to add comment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateTaskFile(file.name, file.size);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(',')[1];
        const res = await fetch(`/api/tasks/${taskId}/files`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ filename: file.name, mimeType: file.type, data: base64 }),
        });
        const data = await res.json();
        if (res.ok) {
          setFiles(prev => [data.file, ...prev]);
          toast.success(`"${file.name}" attached. Task owner and assignee were notified.`);
        } else {
          toast.error(data.error || 'Failed to upload file.');
        }
      } catch {
        toast.error('Failed to upload file.');
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      toast.error('Failed to read file.');
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const deleteFile = async (fileId: string) => {
    const res = await fetch(`/api/tasks/${taskId}/files/${fileId}`, { method: 'DELETE', credentials: 'include' });
    if (res.ok) {
      setFiles(prev => prev.filter(f => f._id !== fileId));
      toast.success('File removed.');
    } else {
      toast.error('Failed to delete file.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="fixed inset-y-0 right-0 w-full max-w-md bg-white border-l border-secondary-200 shadow-2xl z-50 flex flex-col"
    >
      <motion.div className="p-5 border-b border-secondary-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-primary-600 uppercase tracking-wider">Task collaboration</p>
          <h3 className="font-bold text-secondary-900 truncate">{taskTitle}</h3>
          <p className="text-[10px] text-secondary-400 mt-1">Select this task to attach files and comment</p>
        </div>
        <button type="button" onClick={onClose} className="p-2 hover:bg-secondary-100 rounded-xl">
          <X className="w-5 h-5 text-secondary-400" />
        </button>
      </motion.div>

      <div className="flex border-b border-secondary-100">
        {(['comments', 'files'] as const).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-sm font-bold capitalize flex items-center justify-center gap-2 ${
              tab === t ? 'text-primary-600 border-b-2 border-primary-600' : 'text-secondary-400'
            }`}
          >
            {t === 'comments' ? <MessageSquare className="w-4 h-4" /> : <Paperclip className="w-4 h-4" />}
            {t} {t === 'comments' ? `(${comments.length})` : `(${files.length})`}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          </div>
        ) : tab === 'comments' ? (
          <motion.div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-sm text-secondary-400 text-center py-8">No comments yet. Start the conversation.</p>
            ) : (
              comments.map(c => (
                <div key={c._id} className={`flex gap-3 ${c.userId?._id === currentUserId ? 'flex-row-reverse' : ''}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                    c.userId?._id === currentUserId
                      ? 'bg-primary-600 text-white rounded-br-md'
                      : 'bg-secondary-50 text-secondary-800 rounded-bl-md'
                  }`}>
                    <p className="text-[10px] font-bold opacity-70 mb-1">{c.userId?.name || 'User'}</p>
                    <p>{c.text}</p>
                    <p className="text-[10px] opacity-60 mt-1">{timeAgo(c.createdAt)}</p>
                  </div>
                </div>
              ))
            )}
          </motion.div>
        ) : (
          <div className="space-y-3">
            <div className="p-3 bg-primary-50 border border-primary-100 rounded-xl flex gap-2">
              <Bell className="w-4 h-4 text-primary-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-primary-800 leading-relaxed">
                Upload a file to link it to this task. The task owner and assignee get an in-app notification.
              </p>
            </div>

            <label className={`flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-colors ${
              uploading
                ? 'border-primary-300 bg-primary-50/50 pointer-events-none'
                : 'border-secondary-200 hover:border-primary-300 hover:bg-primary-50/30'
            }`}>
              {uploading ? (
                <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
              ) : (
                <Paperclip className="w-6 h-6 text-secondary-400" />
              )}
              <span className="text-sm font-bold text-secondary-700">
                {uploading ? 'Uploading & linking to task...' : 'Choose file to attach'}
              </span>
              <span className="text-[10px] text-secondary-400 text-center px-2">
                Max 5MB · {TASK_FILE_FORMATS_LABEL}
              </span>
              <input
                type="file"
                className="hidden"
                accept={TASK_FILE_ACCEPT}
                onChange={handleFileUpload}
                disabled={uploading}
              />
            </label>

            {files.length === 0 ? (
              <p className="text-sm text-secondary-400 text-center py-6">No files attached to this task yet.</p>
            ) : (
              files.map(f => {
                const isImage = isImageFile(f.mimeType, f.filename);
                const downloadUrl = `/api/tasks/${taskId}/files/${f._id}/download`;
                return (
                  <div key={f._id} className="p-3 bg-secondary-50 rounded-xl border border-secondary-100">
                    {isImage && (
                      <a href={downloadUrl} target="_blank" rel="noopener noreferrer" className="block mb-2">
                        <img
                          src={downloadUrl}
                          alt={f.filename}
                          className="max-h-32 w-full object-cover rounded-lg border border-secondary-200"
                        />
                      </a>
                    )}
                    <div className="flex items-center gap-3">
                      {isImage ? (
                        <ImageIcon className="w-4 h-4 text-primary-500 flex-shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-secondary-400 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-secondary-900 truncate">{f.filename}</p>
                        <p className="text-[10px] text-secondary-400">
                          {formatFileSize(f.size)} · {getUploaderName(f.userId)} · {timeAgo(f.createdAt)}
                        </p>
                      </div>
                      <a
                        href={downloadUrl}
                        download={f.filename}
                        className="p-2 hover:bg-white rounded-lg text-primary-600"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      {getUploaderId(f.userId) === currentUserId && (
                        <button
                          type="button"
                          onClick={() => deleteFile(f._id)}
                          className="p-2 hover:bg-error/10 rounded-lg text-error"
                          title="Remove file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {tab === 'comments' && (
        <form onSubmit={postComment} className="p-4 border-t border-secondary-100 flex gap-2">
          <input
            value={commentText}
            onChange={e => setCommentText(e.target.value)}
            placeholder="Write a comment..."
            className="flex-1 px-4 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500"
          />
          <button type="submit" disabled={submitting || !commentText.trim()} className="p-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50">
            <Send className="w-5 h-5" />
          </button>
        </form>
      )}
    </motion.div>
  );
};
