import React, { useState, useEffect, useRef } from 'react';
import { User as UserIcon, Lock, Bell, Palette, Shield, Save, Eye, EyeOff, Check, AlertCircle, X, Plug, Github, HardDrive, Camera, Trash2 } from 'lucide-react';
import { UserAvatar } from '../components/UserAvatar';
import { motion, AnimatePresence } from 'motion/react';
import { DashboardLayout } from '../components/DashboardLayout';
import { applyAccentColor, applyDisplayMode, type AccentId, type DisplayMode } from '../lib/theme';
import type { NotifPrefs, User } from '../types';

interface SettingsProps {
  user: User;
  onLogout: () => void;
  onUserUpdate?: (user: User) => void;
}

type Tab = 'profile' | 'password' | 'notifications' | 'appearance' | 'integrations';

function getInitials(name: string) {
  return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
}

export const Settings: React.FC<SettingsProps> = ({ user, onLogout, onUserUpdate }) => {
  const [activeTab, setActiveTab] = useState<Tab>('profile');

  // Profile state
  const [profileData, setProfileData] = useState({ name: user?.name || '', email: user?.email || '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>(user?.avatar || '');
  const [avatarChanged, setAvatarChanged] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Keep avatarPreview in sync when user prop updates (e.g. after save)
  useEffect(() => {
    if (!avatarChanged) setAvatarPreview(user?.avatar || '');
  }, [user?.avatar, avatarChanged]);

  // Password state
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Notification preferences
  const [notifPrefs, setNotifPrefs] = useState({
    taskReminders: true,
    taskAssigned: true,
    chatMessages: true,
    teamUpdates: false,
    weeklyDigest: true,
    overdueAlerts: true,
  });
  const [notifSaved, setNotifSaved] = useState(false);

  // Appearance
  const [accentColor, setAccentColor] = useState(() => localStorage.getItem('collaborax_accent') || 'indigo');
  const [displayMode, setDisplayMode] = useState(() => localStorage.getItem('collaborax_display') || 'comfortable');

  const [integrations, setIntegrations] = useState({
    slackWebhook: '',
    githubUsername: '',
    googleDriveFolderUrl: '',
    enabled: { slack: false, github: false, gdrive: false },
  });
  const [integrationsSaved, setIntegrationsSaved] = useState(false);
  const [slackTesting, setSlackTesting] = useState(false);
  const [slackTestMsg, setSlackTestMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.notifPrefs && typeof user.notifPrefs === 'object') {
      setNotifPrefs(prev => ({ ...prev, ...(user.notifPrefs as NotifPrefs) }));
    }
  }, [user]);

  useEffect(() => {
    fetch('/api/user/integrations', { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.integrations) setIntegrations(d.integrations); })
      .catch(() => {});
  }, []);

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'password', label: 'Password', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'integrations', label: 'Integrations', icon: Plug },
    { id: 'appearance', label: 'Appearance', icon: Palette },
  ];

  const handleIntegrationsSave = async () => {
    try {
      await fetch('/api/user/integrations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(integrations),
      });
      setIntegrationsSaved(true);
      setTimeout(() => setIntegrationsSaved(false), 2000);
    } catch { /* silent */ }
  };

  const testSlack = async () => {
    setSlackTesting(true);
    setSlackTestMsg(null);
    try {
      const res = await fetch('/api/integrations/test-slack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ webhookUrl: integrations.slackWebhook }),
      });
      const data = await res.json();
      setSlackTestMsg(res.ok ? data.message : data.error);
    } catch {
      setSlackTestMsg('Failed to test webhook');
    } finally {
      setSlackTesting(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setProfileError('Please select an image file.'); return; }
    if (file.size > 2 * 1024 * 1024) { setProfileError('Image must be under 2 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarPreview(reader.result as string);
      setAvatarChanged(true);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview('');
    setAvatarChanged(true);
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileError(null);
    setProfileSuccess(false);
    try {
      const body: Record<string, unknown> = { ...profileData };
      if (avatarChanged) body.avatar = avatarPreview;
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');
      setProfileSuccess(true);
      setAvatarChanged(false);
      onUserUpdate?.(data.user);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (passwordData.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch('/api/user/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password');
      setPasswordSuccess(true);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      setPasswordError(err.message);
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleNotifSave = async () => {
    try {
      await fetch('/api/user/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(notifPrefs),
      });
      setNotifSaved(true);
      setTimeout(() => setNotifSaved(false), 2000);
    } catch { /* silent */ }
  };

  const NOTIF_OPTIONS = [
    { key: 'taskReminders' as const, label: 'Task reminders', desc: 'Get notified when a task reminder is triggered.' },
    { key: 'taskAssigned' as const, label: 'Task assigned to you', desc: 'Notify when someone assigns you a task.' },
    { key: 'chatMessages' as const, label: 'Chat messages', desc: 'Bell alert when a teammate sends you a private message.' },
    { key: 'teamUpdates' as const, label: 'Team updates', desc: 'New members joining or role changes.' },
    { key: 'weeklyDigest' as const, label: 'Weekly digest', desc: 'A summary of your week every Monday.' },
    { key: 'overdueAlerts' as const, label: 'Overdue task alerts', desc: 'Alert when a task passes its due date.' },
  ];

  const ACCENT_COLORS = [
    { id: 'indigo', label: 'Indigo', class: 'bg-primary-600' },
    { id: 'blue', label: 'Blue', class: 'bg-blue-600' },
    { id: 'emerald', label: 'Emerald', class: 'bg-emerald-600' },
    { id: 'violet', label: 'Violet', class: 'bg-violet-600' },
    { id: 'rose', label: 'Rose', class: 'bg-rose-600' },
    { id: 'amber', label: 'Amber', class: 'bg-amber-600' },
  ];

  const passwordStrength = (pw: string) => {
    if (!pw) return null;
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { label: 'Weak', color: 'bg-error', width: '25%' };
    if (score === 2) return { label: 'Fair', color: 'bg-warning', width: '50%' };
    if (score === 3) return { label: 'Good', color: 'bg-info', width: '75%' };
    return { label: 'Strong', color: 'bg-success', width: '100%' };
  };

  const strength = passwordStrength(passwordData.newPassword);

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-secondary-900 tracking-tight">Settings</h2>
          <p className="text-secondary-500 mt-1">Manage your account, security, and preferences.</p>
        </div>

        {/* Mobile tab bar */}
        <div className="flex lg:hidden overflow-x-auto gap-1 bg-white border border-secondary-200 rounded-2xl p-1.5 mb-6 shadow-sm no-scrollbar">
          {TABS.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap flex-1 justify-center transition-all ${
                  activeTab === tab.id ? 'bg-secondary-900 text-white shadow' : 'text-secondary-500 hover:text-secondary-900'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex gap-8">
          {/* Sidebar Nav — desktop only */}
          <aside className="hidden lg:block w-52 flex-shrink-0">
            {/* Avatar Card */}
            <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-5 mb-4 text-center">
              <div className="relative w-16 h-16 mx-auto mb-3">
                <UserAvatar name={user?.name || 'U'} avatar={avatarPreview || user?.avatar || ''} size="xl" />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-600 text-white rounded-full flex items-center justify-center shadow hover:bg-primary-700 transition-colors"
                  title="Change photo"
                >
                  <Camera className="w-3 h-3" />
                </button>
              </div>
              <p className="font-bold text-secondary-900 text-sm">{user?.name}</p>
              <p className="text-xs text-secondary-500 truncate mt-0.5">{user?.email}</p>
              <span className="mt-2 inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full">
                {user?.role || 'member'}
              </span>
            </div>

            <nav className="space-y-1">
              {TABS.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                      activeTab === tab.id
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-secondary-500 hover:bg-secondary-50 hover:text-secondary-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}

              <div className="pt-3 mt-3 border-t border-secondary-100">
                <div className="flex items-center gap-2 px-4 py-2 text-xs text-secondary-400">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Account secure</span>
                </div>
              </div>
            </nav>
          </aside>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">

              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <motion.div key="profile" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-6">Profile Information</h3>

                    <AnimatePresence>
                      {profileError && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="mb-5 p-3 bg-error/10 border border-error/20 text-error text-sm rounded-xl flex items-center gap-2 font-medium"
                        >
                          <AlertCircle className="w-4 h-4 flex-shrink-0" />
                          {profileError}
                          <button onClick={() => setProfileError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
                        </motion.div>
                      )}
                      {profileSuccess && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="mb-5 p-3 bg-success/10 border border-success/20 text-success text-sm rounded-xl flex items-center gap-2 font-medium"
                        >
                          <Check className="w-4 h-4" /> Profile updated successfully!
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <form onSubmit={handleProfileSave} className="space-y-5">
                      {/* Avatar upload */}
                      <div>
                        <label className="block text-xs font-black text-secondary-600 uppercase tracking-wider mb-3">Profile Photo</label>
                        <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                        <div className="flex items-center gap-4">
                          <div className="relative flex-shrink-0">
                            <UserAvatar name={profileData.name || user?.name || 'U'} avatar={avatarPreview} size="xl" />
                            <button
                              type="button"
                              onClick={() => avatarInputRef.current?.click()}
                              className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary-600 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-primary-700 transition-colors"
                            >
                              <Camera className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex-1">
                            <button
                              type="button"
                              onClick={() => avatarInputRef.current?.click()}
                              className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-secondary-200 rounded-xl text-sm text-secondary-500 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-all w-full justify-center font-medium"
                            >
                              <Camera className="w-4 h-4" />
                              {avatarPreview ? 'Change Photo' : 'Upload Photo'}
                            </button>
                            {avatarPreview && (
                              <button
                                type="button"
                                onClick={handleRemoveAvatar}
                                className="flex items-center gap-1.5 mt-2 text-xs text-error hover:text-error/80 font-medium mx-auto w-full justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Remove photo
                              </button>
                            )}
                            <p className="text-[11px] text-secondary-400 mt-1.5 text-center">JPG, PNG or GIF · Max 2 MB</p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-black text-secondary-600 uppercase tracking-wider mb-2">Full Name</label>
                        <input
                          type="text"
                          required
                          value={profileData.name}
                          onChange={e => setProfileData({ ...profileData, name: e.target.value })}
                          className="w-full px-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-black text-secondary-600 uppercase tracking-wider mb-2">Email Address</label>
                        <input
                          type="email"
                          required
                          value={profileData.email}
                          onChange={e => setProfileData({ ...profileData, email: e.target.value })}
                          className="w-full px-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all font-medium"
                        />
                      </div>

                      <div className="pt-2 flex justify-end">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="submit"
                          disabled={profileLoading}
                          className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-all shadow-lg shadow-primary-200 disabled:opacity-50 text-sm"
                        >
                          {profileLoading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <Save className="w-4 h-4" />
                          )}
                          Save Changes
                        </motion.button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* Password Tab */}
              {activeTab === 'password' && (
                <motion.div key="password" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-6">Change Password</h3>

                    <AnimatePresence>
                      {passwordError && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="mb-5 p-3 bg-error/10 border border-error/20 text-error text-sm rounded-xl flex items-center gap-2 font-medium"
                        >
                          <AlertCircle className="w-4 h-4 flex-shrink-0" />
                          {passwordError}
                          <button onClick={() => setPasswordError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
                        </motion.div>
                      )}
                      {passwordSuccess && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="mb-5 p-3 bg-success/10 border border-success/20 text-success text-sm rounded-xl flex items-center gap-2 font-medium"
                        >
                          <Check className="w-4 h-4" /> Password changed successfully!
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <form onSubmit={handlePasswordSave} className="space-y-5">
                      {[
                        { key: 'currentPassword' as const, label: 'Current Password', showKey: 'current' as const },
                        { key: 'newPassword' as const, label: 'New Password', showKey: 'new' as const },
                        { key: 'confirmPassword' as const, label: 'Confirm New Password', showKey: 'confirm' as const },
                      ].map(field => (
                        <div key={field.key}>
                          <label className="block text-xs font-black text-secondary-600 uppercase tracking-wider mb-2">{field.label}</label>
                          <div className="relative">
                            <input
                              type={showPasswords[field.showKey] ? 'text' : 'password'}
                              required
                              value={passwordData[field.key]}
                              onChange={e => setPasswordData({ ...passwordData, [field.key]: e.target.value })}
                              className="w-full px-4 py-3 pr-12 bg-secondary-50 border border-secondary-200 rounded-xl text-sm focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all font-medium"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasswords({ ...showPasswords, [field.showKey]: !showPasswords[field.showKey] })}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600 p-1"
                            >
                              {showPasswords[field.showKey] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                          {field.key === 'newPassword' && strength && (
                            <div className="mt-2">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider">Password strength</span>
                                <span className={`text-[10px] font-black ${
                                  strength.label === 'Weak' ? 'text-error' :
                                  strength.label === 'Fair' ? 'text-warning' :
                                  strength.label === 'Good' ? 'text-info' : 'text-success'
                                }`}>{strength.label}</span>
                              </div>
                              <div className="h-1.5 bg-secondary-100 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: strength.width }}
                                  className={`h-full rounded-full ${strength.color}`}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}

                      <div className="pt-2 flex justify-end">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="submit"
                          disabled={passwordLoading}
                          className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-all shadow-lg shadow-primary-200 disabled:opacity-50 text-sm"
                        >
                          {passwordLoading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                          Update Password
                        </motion.button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              )}

              {/* Notifications Tab */}
              {activeTab === 'notifications' && (
                <motion.div key="notifications" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-2">Notification Preferences</h3>
                    <p className="text-secondary-500 text-sm mb-6">Choose what you want to be notified about.</p>

                    <div className="space-y-4">
                      {NOTIF_OPTIONS.map(opt => (
                        <div key={opt.key} className="flex items-center justify-between py-4 border-b border-secondary-50 last:border-0">
                          <div>
                            <p className="font-bold text-secondary-900 text-sm">{opt.label}</p>
                            <p className="text-xs text-secondary-400 mt-0.5">{opt.desc}</p>
                          </div>
                          <button
                            onClick={() => setNotifPrefs({ ...notifPrefs, [opt.key]: !notifPrefs[opt.key] })}
                            className={`relative w-12 h-6 rounded-full transition-colors duration-200 flex-shrink-0 ${
                              notifPrefs[opt.key] ? 'bg-primary-600' : 'bg-secondary-200'
                            }`}
                          >
                            <motion.div
                              animate={{ x: notifPrefs[opt.key] ? 24 : 2 }}
                              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                              className="absolute top-1 w-4 h-4 bg-white rounded-full shadow"
                            />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 flex justify-end">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleNotifSave}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-all shadow-lg shadow-primary-200 text-sm"
                      >
                        {notifSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                        {notifSaved ? 'Saved!' : 'Save Preferences'}
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Integrations Tab */}
              {activeTab === 'integrations' && (
                <motion.div key="integrations" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-2">Integrations</h3>
                    <p className="text-secondary-500 text-sm mb-6">Connect CollaboraX with tools your team already uses.</p>

                    <div className="space-y-6">
                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900">
                            <span className="w-8 h-8 bg-[#4A154B]/10 rounded-lg flex items-center justify-center text-[#4A154B] text-xs font-black">S</span>
                            Slack
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={integrations.enabled?.slack}
                              onChange={e => setIntegrations({
                                ...integrations,
                                enabled: { ...integrations.enabled, slack: e.target.checked },
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </div>
                        <input
                          type="url"
                          placeholder="Slack incoming webhook URL"
                          value={integrations.slackWebhook}
                          onChange={e => setIntegrations({ ...integrations, slackWebhook: e.target.value })}
                          className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500 mb-2"
                        />
                        <button
                          type="button"
                          onClick={testSlack}
                          disabled={slackTesting || !integrations.slackWebhook}
                          className="text-xs font-bold text-primary-600 hover:underline disabled:opacity-50"
                        >
                          {slackTesting ? 'Testing...' : 'Send test message'}
                        </button>
                        {slackTestMsg && <p className="text-xs mt-2 text-secondary-500">{slackTestMsg}</p>}
                      </div>

                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900">
                            <Github className="w-5 h-5" />
                            GitHub
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={integrations.enabled?.github}
                              onChange={e => setIntegrations({
                                ...integrations,
                                enabled: { ...integrations.enabled, github: e.target.checked },
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </div>
                        <input
                          type="text"
                          placeholder="GitHub username"
                          value={integrations.githubUsername}
                          onChange={e => setIntegrations({ ...integrations, githubUsername: e.target.value })}
                          className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500"
                        />
                        {integrations.githubUsername && (
                          <a
                            href={`https://github.com/${integrations.githubUsername}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-primary-600 font-bold mt-2 inline-block hover:underline"
                          >
                            View profile →
                          </a>
                        )}
                      </div>

                      <div className="p-4 rounded-xl border border-secondary-100">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 font-bold text-secondary-900">
                            <HardDrive className="w-5 h-5 text-info" />
                            Google Drive
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={integrations.enabled?.gdrive}
                              onChange={e => setIntegrations({
                                ...integrations,
                                enabled: { ...integrations.enabled, gdrive: e.target.checked },
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                          </label>
                        </div>
                        <input
                          type="url"
                          placeholder="Shared folder URL"
                          value={integrations.googleDriveFolderUrl}
                          onChange={e => setIntegrations({ ...integrations, googleDriveFolderUrl: e.target.value })}
                          className="w-full px-3 py-2.5 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500"
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleIntegrationsSave}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 shadow-lg shadow-primary-200 text-sm"
                      >
                        {integrationsSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                        {integrationsSaved ? 'Saved!' : 'Save Integrations'}
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Appearance Tab */}
              {activeTab === 'appearance' && (
                <motion.div key="appearance" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-secondary-900 mb-2">Appearance</h3>
                    <p className="text-secondary-500 text-sm mb-6">Customize how CollaboraX looks for you.</p>

                    <div className="space-y-6">
                      <div>
                        <label className="block text-xs font-black text-secondary-600 uppercase tracking-wider mb-3">Accent Color</label>
                        <div className="flex items-center gap-3 flex-wrap">
                          {ACCENT_COLORS.map(color => (
                            <button
                              key={color.id}
  onClick={() => { setAccentColor(color.id); applyAccentColor(color.id as AccentId); }}
                              title={color.label}
                              className={`w-10 h-10 rounded-full ${color.class} flex items-center justify-center transition-all ${
                                accentColor === color.id ? 'scale-110 ring-4 ring-offset-2 ring-primary-400' : 'hover:scale-105'
                              }`}
                            >
                              {accentColor === color.id && <Check className="w-5 h-5 text-white" />}
                            </button>
                          ))}
                        </div>
                        <p className="text-xs text-secondary-400 mt-3">Accent applies across buttons, links, and highlights in the app.</p>
                      </div>

                      <div className="border-t border-secondary-100 pt-6">
                        <label className="block text-xs font-black text-secondary-600 uppercase tracking-wider mb-3">Display</label>
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            { label: 'Compact', desc: 'Denser layout, more info at once' },
                            { label: 'Comfortable', desc: 'Spacious layout, easier to read' },
                          ].map((opt) => (
                            <button
                              key={opt.label}
                              onClick={() => {
                                const mode = opt.label.toLowerCase() as DisplayMode;
                                setDisplayMode(mode);
                                applyDisplayMode(mode);
                              }}
                              className={`text-left p-4 rounded-xl border-2 transition-all ${
                                displayMode === opt.label.toLowerCase() ? 'border-primary-500 bg-primary-50' : 'border-secondary-200 hover:border-secondary-300'
                              }`}
                            >
                              <p className="font-bold text-secondary-900 text-sm">{opt.label}</p>
                              <p className="text-xs text-secondary-500 mt-0.5">{opt.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>{/* end desktop flex */}
      </div>
    </DashboardLayout>
  );
};
