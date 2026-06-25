import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Send, MessageCircle, Check, CheckCheck, Paperclip, Download,
  FileText, Loader2, Search, Trash2, X, AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { useToast } from '../context/ToastContext';
import type { User } from '../types';

interface ChatUserRef { _id: string; name?: string; email?: string; role?: string; }
interface ChatReadReceipt { userId: ChatUserRef | string; readAt: string; }
interface ChatAttachment { filename: string; mimeType: string; size: number; }

interface ChatMessage {
  _id: string;
  text: string;
  messageType?: 'text' | 'file';
  attachment?: ChatAttachment;
  createdAt: string;
  userId: ChatUserRef | string;
  readBy?: ChatReadReceipt[];
  deletedForEveryone?: boolean;
}

interface TeamMember { _id: string; name: string; email: string; role?: 'admin' | 'manager' | 'user'; }
interface InboxMeta { unreadCount: number; lastText: string; lastAt: string; }

interface DeleteConfirm {
  messageIds: string[];
  canDeleteForEveryone: boolean;
}

const ROLE_LABEL: Record<string, string> = { admin: 'Admin', manager: 'Manager', user: 'Member' };
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const LONG_PRESS_MS = 500;

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}
function getUserId(id: ChatUserRef | string | undefined): string {
  if (!id) return '';
  return typeof id === 'string' ? id : id._id;
}
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function isMessageReadByPeer(msg: ChatMessage, myId: string, peerId: string): boolean {
  if (getUserId(msg.userId) !== myId) return false;
  return (msg.readBy ?? []).some(r => getUserId(r.userId) === peerId);
}
function isImageMime(mime: string) { return mime.startsWith('image/'); }

interface ChatProps { user: User; onLogout: () => void; }

function SentMessageTicks({ read }: { read: boolean }) {
  return read
    ? <CheckCheck className="w-3.5 h-3.5 flex-shrink-0 text-emerald-400" aria-label="Read" />
    : <Check className="w-3.5 h-3.5 flex-shrink-0 text-primary-200/90" aria-label="Sent" />;
}

function ChatFileContent({ msg, isMe }: { msg: ChatMessage; isMe: boolean }) {
  const att = msg.attachment!;
  const fileUrl = `/api/chat/messages/${msg._id}/file`;
  const caption = msg.text && !msg.text.startsWith('📎 ') ? msg.text : null;
  return (
    <div className="space-y-2">
      {isImageMime(att.mimeType) ? (
        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="block">
          <img src={fileUrl} alt={att.filename} className="max-w-full max-h-48 rounded-lg object-cover" />
        </a>
      ) : (
        <a href={fileUrl} download={att.filename}
          className={`flex items-center gap-2 p-2.5 rounded-xl border ${isMe
            ? 'border-primary-400/40 bg-primary-700/40 hover:bg-primary-700/60'
            : 'border-secondary-200 bg-white hover:bg-secondary-50'} transition-colors`}>
          <FileText className={`w-8 h-8 flex-shrink-0 ${isMe ? 'text-primary-100' : 'text-primary-600'}`} />
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-bold truncate ${isMe ? 'text-white' : 'text-secondary-900'}`}>{att.filename}</p>
            <p className={`text-[10px] ${isMe ? 'text-primary-200' : 'text-secondary-500'}`}>{formatFileSize(att.size)}</p>
          </div>
          <Download className={`w-4 h-4 flex-shrink-0 ${isMe ? 'text-primary-200' : 'text-secondary-400'}`} />
        </a>
      )}
      {caption && <p className="whitespace-pre-wrap break-words text-sm">{caption}</p>}
    </div>
  );
}

function ConfirmDeleteModal({
  confirm, onDeleteForMe, onDeleteForEveryone, onCancel, deleting,
}: {
  confirm: DeleteConfirm;
  onDeleteForMe: () => void;
  onDeleteForEveryone: () => void;
  onCancel: () => void;
  deleting: boolean;
}) {
  const count = confirm.messageIds.length;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-secondary-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.93 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.93 }}
        className="bg-white rounded-2xl shadow-2xl border border-secondary-100 w-full max-w-sm overflow-hidden"
      >
        <div className="p-5 border-b border-secondary-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-error/10 flex items-center justify-center flex-shrink-0">
            <Trash2 className="w-5 h-5 text-error" />
          </div>
          <div>
            <p className="font-bold text-secondary-900">Delete {count > 1 ? `${count} messages` : 'message'}?</p>
            <p className="text-xs text-secondary-500 mt-0.5">Choose who this affects</p>
          </div>
          <button onClick={onCancel} className="ml-auto p-1.5 hover:bg-secondary-100 rounded-lg">
            <X className="w-4 h-4 text-secondary-400" />
          </button>
        </div>

        <div className="p-4 space-y-2">
          <button
            onClick={onDeleteForMe}
            disabled={deleting}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-secondary-200 hover:bg-secondary-50 text-left transition-colors disabled:opacity-60"
          >
            <div className="w-8 h-8 rounded-lg bg-secondary-100 flex items-center justify-center flex-shrink-0">
              <Trash2 className="w-4 h-4 text-secondary-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-secondary-900">Delete for Me</p>
              <p className="text-[11px] text-secondary-500">Remove from your chat only. Others still see it.</p>
            </div>
          </button>

          {confirm.canDeleteForEveryone && (
            <button
              onClick={onDeleteForEveryone}
              disabled={deleting}
              className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-error/30 hover:bg-error/5 text-left transition-colors disabled:opacity-60"
            >
              <div className="w-8 h-8 rounded-lg bg-error/10 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-4 h-4 text-error" />
              </div>
              <div>
                <p className="text-sm font-bold text-error">Delete for Everyone</p>
                <p className="text-[11px] text-secondary-500">Removed for both you and the recipient.</p>
              </div>
            </button>
          )}

          <button
            onClick={onCancel}
            disabled={deleting}
            className="w-full p-3 rounded-xl text-sm font-medium text-secondary-600 hover:bg-secondary-50 transition-colors"
          >
            Cancel
          </button>
        </div>
        {deleting && (
          <div className="px-4 pb-4 flex items-center gap-2 text-secondary-500 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Deleting...
          </div>
        )}
      </motion.div>
    </div>
  );
}

export const Chat: React.FC<ChatProps> = ({ user, onLogout }) => {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [inbox, setInbox] = useState<Record<string, InboxMeta>>({});
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<DeleteConfirm | null>(null);
  const [deleting, setDeleting] = useState(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedPeer = members.find(m => m._id === selectedPeerId);

  // ─── Inbox ───────────────────────────────────────────────────────────────
  const fetchInbox = useCallback(async () => {
    try {
      const res = await fetch('/api/chat/conversations', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const map: Record<string, InboxMeta> = {};
      for (const c of data.conversations || []) {
        map[c.partnerId] = { unreadCount: c.unreadCount || 0, lastText: c.lastText || '', lastAt: c.lastAt || '' };
      }
      setInbox(map);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    Promise.all([
      fetch('/api/team', { credentials: 'include' }).then(r => r.ok ? r.json() : { members: [] }),
      fetch('/api/chat/conversations', { credentials: 'include' }).then(r => r.ok ? r.json() : { conversations: [] }),
    ]).then(([teamData, convData]) => {
      setMembers((teamData.members || []).filter((m: TeamMember) => m._id !== user._id));
      const map: Record<string, InboxMeta> = {};
      for (const c of convData.conversations || []) {
        map[c.partnerId] = { unreadCount: c.unreadCount || 0, lastText: c.lastText || '', lastAt: c.lastAt || '' };
      }
      setInbox(map);
    }).catch(() => toast.error('Failed to load team members.'))
      .finally(() => setLoadingMembers(false));
  }, [user._id, toast]);

  useEffect(() => {
    const interval = setInterval(fetchInbox, 3000);
    return () => clearInterval(interval);
  }, [fetchInbox]);

  useEffect(() => {
    const withId = searchParams.get('with');
    if (withId && members.some(m => m._id === withId)) setSelectedPeerId(withId);
  }, [searchParams, members]);

  // ─── Mark read ───────────────────────────────────────────────────────────
  const markAsRead = useCallback(async (peerId: string) => {
    try {
      await fetch('/api/chat/mark-read', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ recipientId: peerId }),
      });
      await fetchInbox();
    } catch { /* silent */ }
  }, [fetchInbox]);

  // ─── Messages ────────────────────────────────────────────────────────────
  const fetchMessages = useCallback(async (peerId: string, initial = false) => {
    if (initial) setLoadingMessages(true);
    try {
      const res = await fetch(`/api/chat/messages?with=${encodeURIComponent(peerId)}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } finally { if (initial) setLoadingMessages(false); }
  }, []);

  useEffect(() => {
    if (!selectedPeerId) { setMessages([]); setSelectedIds(new Set()); setSelectMode(false); return; }
    fetchMessages(selectedPeerId, true);
    markAsRead(selectedPeerId);
    const interval = setInterval(() => {
      markAsRead(selectedPeerId);
      fetchMessages(selectedPeerId, false);
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedPeerId, fetchMessages, markAsRead]);

  useEffect(() => {
    if (!selectMode) setSelectedIds(new Set());
  }, [selectMode]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ─── Selection helpers ───────────────────────────────────────────────────
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const startLongPress = (id: string) => {
    longPressTimer.current = setTimeout(() => {
      setSelectMode(true);
      setSelectedIds(new Set([id]));
    }, LONG_PRESS_MS);
  };

  const cancelLongPress = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const handleMessageClick = (id: string) => {
    if (selectMode) toggleSelect(id);
  };

  const handleContextMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setSelectMode(true);
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const openDeleteConfirm = () => {
    if (selectedIds.size === 0) return;
    const ids = [...selectedIds];
    const canDeleteForEveryone = ids.every(id => {
      const msg = messages.find(m => m._id === id);
      return msg && getUserId(msg.userId) === user._id && !msg.deletedForEveryone;
    });
    setDeleteConfirm({ messageIds: ids, canDeleteForEveryone });
  };

  const handleDeleteForMe = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch('/api/chat/messages/delete-for-me', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ messageIds: deleteConfirm.messageIds }),
      });
      if (res.ok) {
        setMessages(prev => prev.filter(m => !deleteConfirm.messageIds.includes(m._id)));
        toast.success('Message deleted for you.');
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || 'Failed to delete.');
      }
    } finally {
      setDeleting(false);
      setDeleteConfirm(null);
      setSelectMode(false);
      setSelectedIds(new Set());
      fetchInbox();
    }
  };

  const handleDeleteForEveryone = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch('/api/chat/messages/delete-for-everyone', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ messageIds: deleteConfirm.messageIds }),
      });
      if (res.ok) {
        setMessages(prev => prev.map(m =>
          deleteConfirm.messageIds.includes(m._id)
            ? { ...m, deletedForEveryone: true, text: 'This message was deleted.', messageType: 'text' as const, attachment: undefined }
            : m
        ));
        toast.success('Message deleted for everyone.');
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || 'Failed to delete.');
      }
    } finally {
      setDeleting(false);
      setDeleteConfirm(null);
      setSelectMode(false);
      setSelectedIds(new Set());
      fetchInbox();
    }
  };

  // ─── Send ─────────────────────────────────────────────────────────────────
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending || !selectedPeerId) return;
    setSending(true);
    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ text, recipientId: selectedPeerId }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, data.message]);
        setText('');
        fetchInbox();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'Failed to send message.');
      }
    } finally { setSending(false); }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file || !selectedPeerId) return;
    if (file.size > MAX_FILE_BYTES) { toast.error('File must be under 5MB.'); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(',')[1];
        const res = await fetch('/api/chat/files', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
          body: JSON.stringify({ filename: file.name, mimeType: file.type, data: base64, caption: text.trim() || undefined, recipientId: selectedPeerId }),
        });
        const data = await res.json();
        if (res.ok) { setMessages(prev => [...prev, data.message]); setText(''); fetchInbox(); toast.success('File uploaded.'); }
        else toast.error(data.error || 'Failed to upload file.');
      } catch { toast.error('Failed to upload file.'); }
      finally { setUploading(false); }
    };
    reader.onerror = () => { toast.error('Failed to read file.'); setUploading(false); };
    reader.readAsDataURL(file);
  };

  // ─── Format helpers ──────────────────────────────────────────────────────
  const formatTime = (d: string) =>
    new Date(d).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  const formatSidebarTime = (iso: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    const sameDay = d.toDateString() === new Date().toDateString();
    return sameDay ? formatTime(iso) : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const filteredMembers = members.filter(m => {
    const q = memberSearch.trim().toLowerCase();
    return !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
  });

  const sidebarItems = useMemo(() =>
    [...filteredMembers]
      .map(m => ({ member: m, meta: inbox[m._id] }))
      .sort((a, b) => {
        const ua = a.meta?.unreadCount ?? 0, ub = b.meta?.unreadCount ?? 0;
        if (ua !== ub) return ub - ua;
        const ta = a.meta?.lastAt ? new Date(a.meta.lastAt).getTime() : 0;
        const tb = b.meta?.lastAt ? new Date(b.meta.lastAt).getTime() : 0;
        if (ta !== tb) return tb - ta;
        return a.member.name.localeCompare(b.member.name);
      }), [filteredMembers, inbox]);

  const totalUnread = useMemo(() => {
    let s = 0;
    for (const m of Object.values(inbox) as InboxMeta[]) s += m.unreadCount || 0;
    return s;
  }, [inbox]);

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-5xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-secondary-900 flex items-center gap-2">
            <MessageCircle className="w-7 h-7 text-primary-600" />
            Private Messages
          </h2>
          <p className="text-secondary-500 text-sm mt-1">
            Pick any team member · Only you and them can see the conversation
            {totalUnread > 0 && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-error text-white text-xs font-bold">
                {totalUnread} unread
              </span>
            )}
          </p>
        </div>

        <div className="flex-1 flex gap-4 min-h-0">
          {/* ── Sidebar ── */}
          <div className="w-full sm:w-72 flex-shrink-0 bg-white rounded-2xl border border-secondary-100 shadow-sm flex flex-col overflow-hidden">
            <div className="p-3 border-b border-secondary-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                <input value={memberSearch} onChange={e => setMemberSearch(e.target.value)}
                  placeholder="Search members..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-secondary-50 border border-secondary-200 rounded-xl outline-none focus:border-primary-500" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {loadingMembers ? (
                <p className="text-center text-secondary-400 text-sm py-8">Loading members...</p>
              ) : sidebarItems.length === 0 ? (
                <p className="text-center text-secondary-400 text-sm py-8">No other team members yet.</p>
              ) : sidebarItems.map(({ member: m, meta }) => {
                const unread = meta?.unreadCount ?? 0;
                const hasUnread = unread > 0 && selectedPeerId !== m._id;
                return (
                  <button key={m._id} type="button" onClick={() => { setSelectedPeerId(m._id); setSelectMode(false); }}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${
                      selectedPeerId === m._id ? 'bg-primary-50 border border-primary-200'
                        : hasUnread ? 'bg-error/5 border border-error/20 hover:bg-error/10'
                          : 'hover:bg-secondary-50 border border-transparent'}`}>
                    <div className="relative flex-shrink-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold ${hasUnread ? 'bg-error/10 text-error' : 'bg-secondary-100 text-secondary-600'}`}>
                        {getInitials(m.name)}
                      </div>
                      {hasUnread && (
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-error text-white text-[10px] font-bold">
                          {unread > 9 ? '9+' : unread}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className={`text-sm truncate ${hasUnread ? 'font-extrabold text-secondary-900' : 'font-bold text-secondary-900'}`}>{m.name}</p>
                        {m.role && m.role !== 'user' && (
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md flex-shrink-0 ${m.role === 'admin' ? 'bg-error/10 text-error' : 'bg-warning/10 text-warning'}`}>
                            {ROLE_LABEL[m.role]}
                          </span>
                        )}
                      </div>
                      <p className={`text-[11px] truncate ${hasUnread ? 'text-secondary-700 font-medium' : 'text-secondary-500'}`}>
                        {meta?.lastText ? (hasUnread ? `New: ${meta.lastText}` : meta.lastText) : 'Tap to start chatting'}
                      </p>
                    </div>
                    {meta?.lastAt && <span className="text-[10px] text-secondary-400 flex-shrink-0">{formatSidebarTime(meta.lastAt)}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Chat panel ── */}
          <div className="flex-1 min-w-0 bg-white rounded-2xl border border-secondary-100 shadow-sm flex flex-col overflow-hidden">
            {!selectedPeerId ? (
              <div className="flex-1 flex items-center justify-center p-8 text-center">
                <div>
                  <MessageCircle className="w-12 h-12 text-secondary-300 mx-auto mb-3" />
                  <p className="text-secondary-500 text-sm">Select a team member to start a private conversation.</p>
                </div>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="px-4 py-3 border-b border-secondary-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold">
                    {getInitials(selectedPeer?.name || 'U')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-secondary-900 text-sm truncate">{selectedPeer?.name}</p>
                      {selectedPeer?.role && selectedPeer.role !== 'user' && (
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md ${selectedPeer.role === 'admin' ? 'bg-error/10 text-error' : 'bg-warning/10 text-warning'}`}>
                          {ROLE_LABEL[selectedPeer.role]}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-secondary-500 truncate">{selectedPeer?.email}</p>
                  </div>
                </div>

                {/* Selection toolbar */}
                <AnimatePresence>
                  {selectMode && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-4 py-2 bg-primary-50 border-b border-primary-100 flex items-center gap-3 overflow-hidden"
                    >
                      <span className="text-sm font-bold text-primary-700">
                        {selectedIds.size} selected
                      </span>
                      <div className="flex-1" />
                      {selectedIds.size > 0 && (
                        <button
                          onClick={openDeleteConfirm}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-error text-white text-sm font-bold rounded-lg hover:bg-error/90 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}
                      <button
                        onClick={() => setSelectMode(false)}
                        className="p-1.5 hover:bg-primary-100 rounded-lg"
                      >
                        <X className="w-4 h-4 text-primary-600" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Message list */}
                <div className="flex-1 overflow-y-auto p-4 space-y-1">
                  {!selectMode && (
                    <p className="text-center text-[10px] text-secondary-400 py-1 select-none">
                      Right-click or long-press a message to select
                    </p>
                  )}
                  {loadingMessages ? (
                    <p className="text-center text-secondary-400 py-12">Loading messages...</p>
                  ) : messages.length === 0 ? (
                    <p className="text-center text-secondary-400 py-12">
                      No messages yet. Say hello to {selectedPeer?.name?.split(' ')[0] || 'them'}!
                    </p>
                  ) : messages.map(msg => {
                    const isMe = getUserId(msg.userId) === user._id;
                    const isRead = isMe && isMessageReadByPeer(msg, user._id, selectedPeerId!);
                    const isFile = msg.messageType === 'file' && msg.attachment;
                    const isSelected = selectedIds.has(msg._id);
                    const isDeleted = !!msg.deletedForEveryone;

                    return (
                      <motion.div
                        key={msg._id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-2 py-1 rounded-xl transition-colors ${
                          isSelected ? 'bg-primary-50/80' : selectMode ? 'hover:bg-secondary-50/50' : ''
                        } ${isMe ? 'flex-row-reverse' : ''}`}
                        onClick={() => handleMessageClick(msg._id)}
                        onContextMenu={e => handleContextMenu(e, msg._id)}
                        onTouchStart={() => startLongPress(msg._id)}
                        onTouchEnd={cancelLongPress}
                        onTouchMove={cancelLongPress}
                        style={{ cursor: selectMode ? 'pointer' : 'default' }}
                      >
                        {/* Selection checkbox */}
                        {selectMode && (
                          <div className={`flex-shrink-0 flex items-center ${isMe ? 'order-last ml-1' : 'mr-1'}`}>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                              isSelected ? 'bg-primary-600 border-primary-600' : 'border-secondary-300 bg-white'
                            }`}>
                              {isSelected && <Check className="w-3 h-3 text-white" />}
                            </div>
                          </div>
                        )}

                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                          isMe ? 'bg-primary-600 text-white' : 'bg-secondary-100 text-secondary-600'
                        }`}>
                          {getInitials(isMe ? user.name : (selectedPeer?.name || 'U'))}
                        </div>

                        <div className={`max-w-[75%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          {isDeleted ? (
                            <div className={`px-3 py-2 rounded-2xl text-sm border ${
                              isMe
                                ? 'bg-secondary-100 border-secondary-200 rounded-br-md'
                                : 'bg-secondary-50 border-secondary-200 rounded-bl-md'
                            }`}>
                              <p className="text-secondary-400 italic text-sm flex items-center gap-1.5">
                                <span>🚫</span> This message was deleted.
                              </p>
                              <div className="flex items-center justify-end gap-1 mt-1">
                                <span className="text-[10px] text-secondary-400">{formatTime(msg.createdAt)}</span>
                              </div>
                            </div>
                          ) : (
                            <div className={`p-3 rounded-2xl text-sm ${
                              isMe
                                ? 'bg-primary-600 text-white rounded-br-md'
                                : 'bg-secondary-50 text-secondary-800 rounded-bl-md'
                            }`}>
                              {isFile ? <ChatFileContent msg={msg} isMe={isMe} /> : (
                                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                              )}
                              <div className={`flex items-center justify-end gap-1 mt-1.5 ${
                                isMe ? 'text-primary-100/80' : 'text-secondary-400'
                              }`}>
                                <span className="text-[10px] leading-none">{formatTime(msg.createdAt)}</span>
                                {isMe && <SentMessageTicks read={isRead} />}
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                  <motion.div ref={bottomRef} />
                </div>

                {/* Input */}
                <form onSubmit={send} className="p-4 border-t border-secondary-100 flex gap-2">
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} disabled={uploading || sending} />
                  <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading || sending}
                    title="Upload file (max 5MB)"
                    className="px-3 py-3 bg-secondary-50 border border-secondary-200 text-secondary-500 rounded-xl hover:bg-secondary-100 hover:text-primary-600 disabled:opacity-50 transition-colors">
                    {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
                  </button>
                  <input value={text} onChange={e => setText(e.target.value)}
                    placeholder={uploading ? 'Uploading file...' : 'Type a private message...'}
                    disabled={uploading}
                    className="flex-1 px-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10 disabled:opacity-60" />
                  <button type="submit" disabled={sending || uploading || !text.trim()}
                    className="px-5 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2">
                    <Send className="w-4 h-4" /> Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <ConfirmDeleteModal
            confirm={deleteConfirm}
            onDeleteForMe={handleDeleteForMe}
            onDeleteForEveryone={handleDeleteForEveryone}
            onCancel={() => setDeleteConfirm(null)}
            deleting={deleting}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};
