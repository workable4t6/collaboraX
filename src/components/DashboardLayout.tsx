import React, { useState, useEffect, useRef } from 'react';
import { Layout as LayoutIcon, LogOut, Settings, Bell, Search, Users, Calendar, CheckCircle2, X, Check, Trash2, Menu, BarChart3, MessageCircle, Zap, Clock } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

interface Notification {
  _id: string;
  message: string;
  read: boolean;
  createdAt: string;
  type?: string;
  fromUserId?: string;
}

function isChatNotification(n: Notification) {
  return n.type === 'chat' || n.message.startsWith('💬 ') || n.message.startsWith('New message from ');
}

interface DashboardLayoutProps {
  user: any;
  onLogout: () => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ user, onLogout, children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [headerSearch, setHeaderSearch] = useState('');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [chatUnreadTotal, setChatUnreadTotal] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchChatUnread = async () => {
    try {
      const res = await fetch('/api/chat/unread-total', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setChatUnreadTotal(data.total || 0);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
    fetchChatUnread();
    const interval = setInterval(() => {
      fetchNotifications();
      fetchChatUnread();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (location.pathname === '/chat') fetchChatUnread();
  }, [location.pathname]);

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const prevUnreadRef = useRef(0);

  const playBellSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    } catch { /* ignore if audio blocked */ }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const newNotifs: Notification[] = data.notifications;
        const newUnread = newNotifs.filter(n => !n.read).length;
        if (newUnread > prevUnreadRef.current && prevUnreadRef.current >= 0) {
          playBellSound();
        }
        prevUnreadRef.current = newUnread;
        setNotifications(newNotifs);
      }
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, { method: 'PATCH', credentials: 'include' });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      }
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) {
        setNotifications(notifications.filter(n => n._id !== id));
      }
    } catch (err) {
      console.error('Failed to delete notification', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  const bellBadgeCount = Math.max(unreadCount, chatUnreadTotal);

  const handleNotificationClick = async (n: Notification) => {
    if (!isChatNotification(n)) return;
    if (!n.read) await markAsRead(n._id);
    setShowNotifications(false);
    const peerId = n.fromUserId;
    navigate(peerId ? `/chat?with=${encodeURIComponent(peerId)}` : '/chat');
    fetchChatUnread();
  };

  const navItems = [
    { icon: LayoutIcon, label: 'Dashboard', path: '/dashboard' },
    { icon: CheckCircle2, label: 'Tasks', path: '/tasks' },
    { icon: Users, label: 'Team', path: '/team' },
    { icon: MessageCircle, label: 'Chats', path: '/chat' },
    { icon: Calendar, label: 'Calendar', path: '/calendar' },
    { icon: BarChart3, label: 'Analytics', path: '/analytics' },
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  const SidebarContent = () => (
    <>
      <div className="p-6 flex items-center gap-2 border-b border-secondary-100 lg:border-0">
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <LayoutIcon className="text-white w-5 h-5" />
        </div>
        <span className="font-bold text-xl tracking-tight text-secondary-900">CollaboraX</span>
        {/* Close button on mobile */}
        <button
          onClick={() => setSidebarOpen(false)}
          className="ml-auto lg:hidden p-1.5 hover:bg-secondary-100 rounded-lg text-secondary-400"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link key={item.label} to={item.path}>
              <motion.div
                whileHover={{ x: 4, backgroundColor: '#f8fafc' }}
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary-50 text-primary-600' : 'text-secondary-600 hover:bg-secondary-50'
                }`}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-primary-600' : 'text-secondary-400'}`} />
                {item.label}
                {item.path === '/chat' && chatUnreadTotal > 0 && (
                  <span className="ml-auto min-w-[20px] h-5 px-1.5 flex items-center justify-center rounded-full bg-error text-white text-[10px] font-bold">
                    {chatUnreadTotal > 99 ? '99+' : chatUnreadTotal}
                  </span>
                )}
                {isActive && item.path !== '/chat' && (
                  <div className="ml-auto w-1.5 h-1.5 bg-primary-600 rounded-full" />
                )}
                {isActive && item.path === '/chat' && chatUnreadTotal === 0 && (
                  <div className="ml-auto w-1.5 h-1.5 bg-primary-600 rounded-full" />
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-secondary-200">
        {/* User info on mobile in sidebar */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 mb-2">
          <UserAvatar name={user.name} avatar={user.avatar} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-secondary-900 truncate">{user.name}</p>
              {user?.trialActive && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-primary-100 text-primary-700 text-[10px] font-black rounded-full leading-none flex-shrink-0">
                  <Zap className="w-2.5 h-2.5" />TRIAL
                </span>
              )}
            </div>
            <p className="text-xs text-secondary-500 truncate">{user.email}</p>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.02, backgroundColor: '#fef2f2' }}
          whileTap={{ scale: 0.98 }}
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-error hover:bg-error/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </motion.button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-secondary-50 flex">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-secondary-900/50 backdrop-blur-sm z-30 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar — fixed on desktop, slide-in drawer on mobile */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-secondary-200 flex-col fixed h-full z-20">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed left-0 top-0 h-full w-72 bg-white z-40 flex flex-col shadow-2xl lg:hidden"
          >
            <SidebarContent />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:ml-64">
        {/* Header */}
        <header className="h-16 bg-white border-b border-secondary-200 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            {/* Hamburger — mobile only */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-secondary-100 rounded-xl text-secondary-500 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Search — hidden on small mobile */}
            <form className="relative hidden sm:block w-64 md:w-96"
              onSubmit={e => { e.preventDefault(); if (headerSearch.trim()) { navigate(`/tasks?q=${encodeURIComponent(headerSearch.trim())}`); setHeaderSearch(''); } }}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 w-4 h-4" />
              <input
                type="text"
                value={headerSearch}
                onChange={e => setHeaderSearch(e.target.value)}
                placeholder="Search tasks..."
                className="w-full pl-10 pr-4 py-2 bg-secondary-50 border border-secondary-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Notification Bell */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2 rounded-lg transition-colors relative ${
                  showNotifications ? 'bg-secondary-100 text-primary-600' : 'text-secondary-400 hover:text-secondary-600 hover:bg-secondary-50'
                }`}
              >
                <Bell className="w-5 h-5" />
                {bellBadgeCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-error text-white text-[10px] font-bold border-2 border-white">
                    {bellBadgeCount > 99 ? '99+' : bellBadgeCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-secondary-100 overflow-hidden z-50"
                  >
                    <div className="p-4 border-b border-secondary-100 flex items-center justify-between bg-secondary-50/50">
                      <h3 className="font-bold text-secondary-900">Notifications</h3>
                      <span className="text-[10px] font-black uppercase tracking-widest bg-primary-100 text-primary-600 px-2 py-0.5 rounded-full">
                        {unreadCount} New
                      </span>
                    </div>
                    <div className="max-h-[400px] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center">
                          <Bell className="w-8 h-8 text-secondary-200 mx-auto mb-2" />
                          <p className="text-sm text-secondary-400">No notifications yet</p>
                        </div>
                      ) : (
                        notifications.map((n) => {
                          const isChat = isChatNotification(n);
                          return (
                            <div
                              key={n._id}
                              role={isChat ? 'button' : undefined}
                              tabIndex={isChat ? 0 : undefined}
                              onClick={isChat ? () => handleNotificationClick(n) : undefined}
                              onKeyDown={isChat ? (e) => { if (e.key === 'Enter') handleNotificationClick(n); } : undefined}
                              className={`p-4 border-b border-secondary-50 last:border-0 transition-colors ${
                                n.read ? 'bg-white' : 'bg-primary-50/30'
                              } ${isChat ? 'cursor-pointer hover:bg-primary-50/50' : ''}`}
                            >
                              <div className="flex gap-3">
                                {isChat ? (
                                  <MessageCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${n.read ? 'text-secondary-300' : 'text-primary-600'}`} />
                                ) : (
                                  <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${n.read ? 'bg-secondary-200' : 'bg-primary-500'}`} />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className={`text-sm leading-relaxed ${n.read ? 'text-secondary-500' : 'text-secondary-900 font-medium'}`}>
                                    {n.message}
                                  </p>
                                  <p className="text-[10px] text-secondary-400 mt-1">
                                    {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(n.createdAt).toLocaleDateString()}
                                  </p>
                                  <div className="flex items-center gap-3 mt-2">
                                    {isChat && (
                                      <span className="text-[10px] font-bold text-primary-600">Open chat →</span>
                                    )}
                                    {!n.read && (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); markAsRead(n._id); }}
                                        className="text-[10px] font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1"
                                      >
                                        <Check className="w-3 h-3" /> Mark as read
                                      </button>
                                    )}
                                    <button
                                      onClick={(e) => { e.stopPropagation(); deleteNotification(n._id); }}
                                      className="text-[10px] font-bold text-secondary-400 hover:text-error flex items-center gap-1"
                                    >
                                      <Trash2 className="w-3 h-3" /> Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User avatar */}
            <div className="flex items-center gap-3 pl-2 sm:pl-4 border-l border-secondary-200">
              <div className="hidden sm:block text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <p className="text-sm font-bold text-secondary-900">{user.name}</p>
                  {user?.trialActive && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-primary-100 text-primary-700 text-[10px] font-black rounded-full leading-none">
                      <Zap className="w-2.5 h-2.5" />PRO
                    </span>
                  )}
                  {user?.plan === 'pro' && !user?.trialActive && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-primary-600 text-white text-[10px] font-black rounded-full leading-none">
                      <Zap className="w-2.5 h-2.5" />PRO
                    </span>
                  )}
                  {user?.plan === 'business' && (
                    <span className="inline-flex items-center px-1.5 py-0.5 bg-secondary-900 text-white text-[10px] font-black rounded-full leading-none">BIZ</span>
                  )}
                </div>
                <p className="text-xs text-secondary-500">{user.email}</p>
              </div>
              <UserAvatar name={user.name} avatar={user.avatar} size="md" />
            </div>
          </div>
        </header>

        {/* Trial banner */}
        {user?.trialActive && user?.planExpiresAt && (() => {
          const msLeft = new Date(user.planExpiresAt).getTime() - Date.now();
          const daysLeft = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
          const urgent = daysLeft <= 2;
          return (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center justify-between gap-3 px-4 sm:px-8 py-2.5 text-sm font-semibold
                ${urgent ? 'bg-error/10 border-b border-error/20 text-error' : 'bg-primary-600 text-white'}`}
            >
              <div className="flex items-center gap-2">
                {urgent ? <Clock className="w-4 h-4 flex-shrink-0" /> : <Zap className="w-4 h-4 flex-shrink-0" />}
                <span>
                  {daysLeft === 0
                    ? 'Your Pro free trial expires today!'
                    : `Pro Free Trial — ${daysLeft} day${daysLeft !== 1 ? 's' : ''} left`}
                </span>
                {!urgent && <span className="opacity-70 text-xs font-normal hidden sm:inline">· No payment needed until trial ends</span>}
              </div>
              <Link
                to="/checkout?plan=pro"
                className={`flex-shrink-0 px-3 py-1 rounded-lg text-xs font-bold transition-colors
                  ${urgent ? 'bg-error text-white hover:bg-error/90' : 'bg-white/20 hover:bg-white/30 text-white'}`}
              >
                Upgrade Now
              </Link>
            </motion.div>
          );
        })()}

        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};
