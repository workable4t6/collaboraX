import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Mail, Shield, Crown, User, MoreVertical, X, Check, Trash2, Search, Clock, Copy, Eye, EyeOff, CheckSquare, Square, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DashboardLayout } from '../components/DashboardLayout';

interface TeamMember {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'user';
  createdAt: string;
}

interface TeamProps {
  user: any;
  onLogout: () => void;
}

const ROLE_CONFIG = {
  admin: { label: 'Admin', icon: Crown, badge: 'bg-error/10 text-error border-error/20' },
  manager: { label: 'Manager', icon: Shield, badge: 'bg-warning/10 text-warning border-warning/20' },
  user: { label: 'Member', icon: User, badge: 'bg-info/10 text-info border-info/20' },
};

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

const AVATAR_COLORS = [
  'bg-primary-100 text-primary-700',
  'bg-success/10 text-success',
  'bg-warning/10 text-warning',
  'bg-error/10 text-error',
  'bg-info/10 text-info',
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export const Team: React.FC<TeamProps> = ({ user, onLogout }) => {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [showInvitePassword, setShowInvitePassword] = useState(false);
  const [inviteRole, setInviteRole] = useState<'user' | 'manager'>('user');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const [inviteCredentials, setInviteCredentials] = useState<{ email: string; password: string } | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [roleChanging, setRoleChanging] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    fetchTeam();
  }, []);

  useEffect(() => {
    const handleClick = () => setOpenMenuId(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const fetchTeam = async () => {
    try {
      const res = await fetch('/api/team', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members);
      } else {
        setError('Failed to load team members.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteLoading(true);
    setInviteError(null);
    try {
      const res = await fetch('/api/team/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: inviteName, email: inviteEmail, password: invitePassword, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create member');
      setMembers(prev => [...prev, data.user]);
      setInviteSuccess(true);
      setInviteCredentials(data.credentials);
      setInviteName('');
      setInviteEmail('');
      setInvitePassword('');
    } catch (err: any) {
      setInviteError(err.message);
    } finally {
      setInviteLoading(false);
    }
  };

  const handleRoleChange = async (memberId: string, newRole: string) => {
    setRoleChanging(memberId);
    try {
      const res = await fetch(`/api/team/${memberId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setMembers(members.map(m => m._id === memberId ? { ...m, role: newRole as any } : m));
      }
    } catch {
      setError('Failed to update role.');
    } finally {
      setRoleChanging(null);
      setOpenMenuId(null);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      const res = await fetch(`/api/team/${memberId}`, { method: 'DELETE', credentials: 'include' });
      const data = await res.json();
      if (res.ok) {
        setMembers(prev => prev.filter(m => m._id !== memberId));
        setSelectedIds(prev => { const s = new Set(prev); s.delete(memberId); return s; });
      } else {
        setError(data.error || 'Failed to remove member.');
      }
    } catch {
      setError('Failed to remove member.');
    }
    setOpenMenuId(null);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      const res = await fetch('/api/team', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      const data = await res.json();
      if (res.ok) {
        setMembers(prev => prev.filter(m => !selectedIds.has(m._id)));
        setSelectedIds(new Set());
        setShowDeleteConfirm(false);
      } else {
        setError(data.error || 'Failed to delete members.');
      }
    } catch {
      setError('Failed to delete members.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const toggleSelectAll = () => {
    const deletable = filtered.filter(m => !isCurrentUser(m._id));
    if (deletable.every(m => selectedIds.has(m._id))) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(deletable.map(m => m._id)));
    }
  };

  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isCurrentUser = (memberId: string) => user?._id === memberId;
  const isAdmin = user?.role === 'admin';

  const roleStats = {
    admin: members.filter(m => m.role === 'admin').length,
    manager: members.filter(m => m.role === 'manager').length,
    user: members.filter(m => m.role === 'user').length,
  };

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold text-secondary-900 tracking-tight">Team</h2>
            <p className="text-secondary-500 mt-1">Manage your workspace members and roles.</p>
          </div>
          {isAdmin && (
            <motion.button
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowInviteModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-200"
            >
              <UserPlus className="w-5 h-5" />
              Invite Member
            </motion.button>
          )}
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 p-4 bg-error/10 border border-error/20 text-error rounded-xl flex items-center justify-between text-sm font-medium"
            >
              {error}
              <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Members', value: members.length, color: 'text-secondary-900', bg: 'bg-secondary-50' },
            { label: 'Admins', value: roleStats.admin, color: 'text-error', bg: 'bg-error/5' },
            { label: 'Managers', value: roleStats.manager, color: 'text-warning', bg: 'bg-warning/5' },
            { label: 'Members', value: roleStats.user, color: 'text-info', bg: 'bg-info/5' },
          ].map(stat => (
            <div key={stat.label} className={`${stat.bg} p-5 rounded-2xl border border-secondary-100`}>
              <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider">{stat.label}</p>
              <h3 className={`text-3xl font-bold mt-1 ${stat.color}`}>{stat.value}</h3>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-6 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-400 w-4 h-4 group-focus-within:text-primary-500 transition-colors" />
          <input
            type="text"
            placeholder="Search members by name or email..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white border border-secondary-200 rounded-2xl text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none shadow-sm transition-all"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-error">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Bulk delete toolbar */}
        <AnimatePresence>
          {selectedIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
              className="flex items-center justify-between gap-3 mb-4 px-4 py-3 bg-error/5 border border-error/20 rounded-2xl"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-secondary-700">
                <Check className="w-4 h-4 text-error" />
                {selectedIds.size} member{selectedIds.size !== 1 ? 's' : ''} selected
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setSelectedIds(new Set())}
                  className="px-3 py-1.5 text-xs font-bold text-secondary-500 hover:text-secondary-700 transition-colors">
                  Cancel
                </button>
                <button onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-error text-white text-xs font-bold rounded-lg hover:bg-error/90 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Selected
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Members List */}
        <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-secondary-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isAdmin && filtered.some(m => !isCurrentUser(m._id)) && (
                <button onClick={toggleSelectAll} className="text-secondary-400 hover:text-primary-600 transition-colors flex-shrink-0">
                  {filtered.filter(m => !isCurrentUser(m._id)).every(m => selectedIds.has(m._id))
                    ? <CheckSquare className="w-4 h-4 text-primary-600" />
                    : <Square className="w-4 h-4" />}
                </button>
              )}
              <h3 className="font-bold text-secondary-900">
                {filtered.length} {filtered.length === 1 ? 'member' : 'members'}
                {searchQuery && ` matching "${searchQuery}"`}
              </h3>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mb-4" />
              <p className="text-secondary-400 font-medium">Loading team...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 bg-secondary-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-secondary-200" />
              </div>
              <h3 className="font-bold text-secondary-900">No members found</h3>
              <p className="text-secondary-500 text-sm mt-1">
                {searchQuery ? 'Try a different search.' : 'Invite your first team member to get started.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-secondary-50">
              {filtered.map((member, idx) => {
                const RoleIcon = ROLE_CONFIG[member.role].icon;
                const isMe = isCurrentUser(member._id);
                const menuOpen = openMenuId === member._id;

                return (
                  <motion.div
                    key={member._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-secondary-50/50 transition-colors group"
                  >
                    {/* Checkbox (admin only, not self) */}
                    {isAdmin && !isMe && (
                      <button
                        onClick={() => toggleSelect(member._id)}
                        className="flex-shrink-0 text-secondary-300 hover:text-primary-600 transition-colors"
                      >
                        {selectedIds.has(member._id)
                          ? <CheckSquare className="w-4 h-4 text-primary-600" />
                          : <Square className="w-4 h-4" />}
                      </button>
                    )}
                    {/* Avatar */}
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${getAvatarColor(member.name)}`}>
                      {getInitials(member.name)}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-secondary-900 text-sm">{member.name}</p>
                        {isMe && (
                          <span className="text-[10px] font-black bg-primary-100 text-primary-600 px-2 py-0.5 rounded-full">You</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3 text-secondary-400" />
                        <p className="text-xs text-secondary-500 truncate">{member.email}</p>
                      </div>
                    </div>

                    {/* Role Badge */}
                    <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold ${ROLE_CONFIG[member.role].badge}`}>
                      <RoleIcon className="w-3.5 h-3.5" />
                      {ROLE_CONFIG[member.role].label}
                    </div>

                    {/* Joined */}
                    <div className="hidden md:flex items-center gap-1 text-xs text-secondary-400">
                      <Clock className="w-3 h-3" />
                      {new Date(member.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                    </div>

                    {/* Actions (admin only, not self) */}
                    {isAdmin && !isMe && (
                      <div className="relative">
                        <button
                          onClick={e => { e.stopPropagation(); setOpenMenuId(menuOpen ? null : member._id); }}
                          className="p-2 text-secondary-300 hover:text-secondary-600 hover:bg-secondary-100 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        <AnimatePresence>
                          {menuOpen && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: -4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -4 }}
                              className="absolute right-0 top-10 w-52 bg-white rounded-xl shadow-xl border border-secondary-100 z-30 overflow-hidden"
                              onClick={e => e.stopPropagation()}
                            >
                              <div className="p-2">
                                <p className="text-[10px] font-black uppercase tracking-wider text-secondary-400 px-3 py-1">Change Role</p>
                                {(['user', 'manager', 'admin'] as const).map(role => {
                                  const RIcon = ROLE_CONFIG[role].icon;
                                  return (
                                    <button
                                      key={role}
                                      onClick={() => handleRoleChange(member._id, role)}
                                      disabled={member.role === role || roleChanging === member._id}
                                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                                        member.role === role ? 'bg-secondary-50 text-secondary-400 cursor-default' : 'hover:bg-secondary-50 text-secondary-600'
                                      }`}
                                    >
                                      <RIcon className="w-3.5 h-3.5" />
                                      {ROLE_CONFIG[role].label}
                                      {member.role === role && <Check className="w-3 h-3 ml-auto text-success" />}
                                    </button>
                                  );
                                })}
                                <div className="border-t border-secondary-100 mt-2 pt-2">
                                  <button
                                    onClick={() => handleRemoveMember(member._id)}
                                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-error hover:bg-error/10 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Remove from team
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      <AnimatePresence>
        {showInviteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-secondary-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowInviteModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-secondary-900">Add a Member</h3>
                  <p className="text-secondary-500 text-sm mt-0.5">Create login credentials to share with your team member.</p>
                </div>
                <button onClick={() => setShowInviteModal(false)} className="p-2 hover:bg-secondary-100 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-secondary-400" />
                </button>
              </div>

              {inviteSuccess && inviteCredentials ? (
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-success/5 border border-success/20 rounded-2xl">
                    <div className="w-10 h-10 bg-success/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-success" />
                    </div>
                    <div>
                      <p className="font-bold text-secondary-900 text-sm">Member Created!</p>
                      <p className="text-secondary-500 text-xs">Share these login credentials with your team member.</p>
                    </div>
                  </div>

                  <div className="bg-secondary-50 border border-secondary-200 rounded-2xl p-4 space-y-3">
                    <p className="text-xs font-black uppercase tracking-widest text-secondary-500 mb-2">Login Credentials</p>
                    {[
                      { label: 'Email', value: inviteCredentials.email },
                      { label: 'Password', value: inviteCredentials.password },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-center justify-between gap-3 bg-white border border-secondary-200 rounded-xl px-3 py-2.5">
                        <div>
                          <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider">{label}</p>
                          <p className="text-sm font-bold text-secondary-800 font-mono">{value}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(value)}
                          className="p-1.5 hover:bg-secondary-100 rounded-lg transition-colors flex-shrink-0"
                          title="Copy"
                        >
                          <Copy className="w-4 h-4 text-secondary-400" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-secondary-400 text-center">
                    Copy and securely share these credentials. The member can change their password in Settings.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setShowInviteModal(false);
                      setInviteSuccess(false);
                      setInviteCredentials(null);
                    }}
                    className="w-full py-3 bg-secondary-900 text-white font-bold rounded-xl hover:bg-secondary-800 transition-colors text-sm"
                  >
                    Done
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleInvite} className="space-y-4">
                  {inviteError && (
                    <div className="p-3 bg-error/10 border border-error/20 text-error text-sm rounded-xl font-medium">
                      {inviteError}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-secondary-600 uppercase tracking-wider mb-2">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 w-4 h-4" />
                      <input
                        type="text"
                        required
                        autoFocus
                        placeholder="John Doe"
                        value={inviteName}
                        onChange={e => setInviteName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-secondary-600 uppercase tracking-wider mb-2">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 w-4 h-4" />
                      <input
                        type="email"
                        required
                        placeholder="member@company.com"
                        value={inviteEmail}
                        onChange={e => setInviteEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-secondary-600 uppercase tracking-wider mb-2">Password</label>
                    <div className="relative">
                      <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 w-4 h-4" />
                      <input
                        type={showInvitePassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Set a password (min 6 chars)"
                        value={invitePassword}
                        onChange={e => setInvitePassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowInvitePassword(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600"
                      >
                        {showInvitePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-secondary-400 mt-1">You'll share this password with the member so they can log in.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-secondary-600 uppercase tracking-wider mb-2">Role</label>
                    <div className="grid grid-cols-2 gap-3">
                      {(['user', 'manager'] as const).map(role => {
                        const RIcon = ROLE_CONFIG[role].icon;
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setInviteRole(role)}
                            className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm font-bold transition-all ${
                              inviteRole === role
                                ? 'border-primary-500 bg-primary-50 text-primary-700'
                                : 'border-secondary-200 text-secondary-600 hover:border-secondary-300'
                            }`}
                          >
                            <RIcon className="w-4 h-4" />
                            {ROLE_CONFIG[role].label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="pt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowInviteModal(false)}
                      className="flex-1 px-4 py-3 border border-secondary-200 text-secondary-600 font-bold rounded-xl hover:bg-secondary-50 transition-colors text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={inviteLoading || !inviteEmail || !invitePassword}
                      className="flex-1 px-4 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-all disabled:opacity-50 shadow-lg shadow-primary-200 text-sm flex items-center justify-center gap-2"
                    >
                      {inviteLoading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          Create Member
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Delete Confirm Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-secondary-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !bulkDeleting && setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="w-11 h-11 bg-error/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5 text-error" />
                </div>
                <div>
                  <h3 className="font-bold text-secondary-900">Delete {selectedIds.size} member{selectedIds.size !== 1 ? 's' : ''}?</h3>
                  <p className="text-secondary-500 text-sm mt-1">
                    This will permanently remove {selectedIds.size === 1 ? 'this member' : 'these members'} and all their associated data. This cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={bulkDeleting}
                  className="flex-1 px-4 py-2.5 border border-secondary-200 text-secondary-600 font-bold rounded-xl hover:bg-secondary-50 transition-colors text-sm disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="flex-1 px-4 py-2.5 bg-error text-white font-bold rounded-xl hover:bg-error/90 transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {bulkDeleting
                    ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Deleting...</>
                    : <><Trash2 className="w-4 h-4" /> Delete</>}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};
