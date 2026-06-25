import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, ArrowRight, Chrome, Zap, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { useSearchParams } from 'react-router-dom';

interface AuthFormProps {
  type: 'login' | 'signup' | 'forgot';
  onSwitch: (type: 'login' | 'signup' | 'forgot') => void;
  onSuccess: (user: any) => void;
}

export const AuthForm: React.FC<AuthFormProps> = ({ type, onSwitch, onSuccess }) => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', rememberMe: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  const planParam = searchParams.get('plan') || '';
  const trialParam = searchParams.get('trial') === 'true';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const endpoint = type === 'login' ? '/api/auth/login' : type === 'signup' ? '/api/auth/signup' : '/api/auth/forgot-password';
    try {
      const body: Record<string, unknown> = { ...formData };
      if (type === 'signup' && planParam) { body.plan = planParam; body.trial = trialParam; }
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Something went wrong');
      if (type === 'forgot') {
        setForgotSuccess(true);
      } else {
        onSuccess(data.user);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const clientId = (window as any).__GOOGLE_CLIENT_ID__ || '';
    if (!clientId) {
      setError('Google login requires GOOGLE_CLIENT_ID to be configured in your .env file and passed to the frontend.');
      return;
    }
    // Google One Tap / redirect flow would go here
    setError('Google OAuth: configure GOOGLE_CLIENT_ID in .env to enable this.');
  };

  if (type === 'forgot' && forgotSuccess) {
    return (
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-secondary-100 text-center">
        <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <Mail className="w-8 h-8 text-success" />
        </div>
        <h2 className="text-2xl font-bold text-secondary-900 mb-2">Check Your Email</h2>
        <p className="text-secondary-500 mb-6">If an account with that email exists, a password reset link has been sent. Check your inbox (and spam folder).</p>
        <button onClick={() => { setForgotSuccess(false); onSwitch('login'); }}
          className="w-full py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-all">
          Back to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-secondary-100">
      {type === 'signup' && trialParam && planParam === 'pro' && (
        <div className="mb-6 flex items-center gap-3 px-4 py-3 bg-primary-50 border border-primary-200 rounded-2xl">
          <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Zap className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <p className="text-xs font-black text-primary-700 uppercase tracking-wider">Pro — 7-Day Free Trial</p>
            <p className="text-xs text-secondary-500 mt-0.5">No payment required. Full Pro access for 7 days.</p>
          </div>
          <Clock className="w-4 h-4 text-primary-400 flex-shrink-0 ml-auto" />
        </div>
      )}
      {type === 'signup' && planParam && !trialParam && (
        <div className="mb-6 flex items-center gap-3 px-4 py-3 bg-secondary-50 border border-secondary-200 rounded-2xl">
          <div className="w-9 h-9 bg-secondary-900 rounded-xl flex items-center justify-center flex-shrink-0">
            <Zap className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <p className="text-xs font-black text-secondary-700 uppercase tracking-wider">{planParam.charAt(0).toUpperCase() + planParam.slice(1)} Plan — Activated</p>
            <p className="text-xs text-secondary-500 mt-0.5">Create your admin account to get started.</p>
          </div>
        </div>
      )}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-secondary-900 tracking-tight">
          {type === 'login' ? 'Welcome Back' : type === 'signup' ? 'Create Admin Account' : 'Reset Password'}
        </h2>
        <p className="text-secondary-500 mt-2">
          {type === 'login' ? 'Enter your credentials to access your workspace'
            : type === 'signup' ? 'You\'ll be the admin — you can add team members after signup'
            : 'Enter your email and we\'ll send a reset link'}
        </p>
      </div>

      {error && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-3 bg-error/10 border border-error/20 text-error text-sm rounded-lg flex items-start gap-2">
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} className="text-error/50 hover:text-error flex-shrink-0">✕</button>
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {type === 'signup' && (
          <div className="relative">
            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 w-5 h-5" />
            <input type="text" placeholder="Full Name" required minLength={2}
              className="w-full pl-10 pr-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none"
              value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
          </div>
        )}
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 w-5 h-5" />
          <input type="email" placeholder="Email Address" required
            className="w-full pl-10 pr-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none"
            value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
        </div>
        {type !== 'forgot' && (
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 w-5 h-5" />
            <input type="password" placeholder={type === 'signup' ? 'Password (min 8 characters)' : 'Password'} required minLength={type === 'signup' ? 8 : 1}
              className="w-full pl-10 pr-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all outline-none"
              value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
          </div>
        )}
        {type === 'login' && (
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-secondary-600 cursor-pointer">
              <input type="checkbox" className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                checked={formData.rememberMe} onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })} />
              Remember me
            </label>
            <button type="button" onClick={() => onSwitch('forgot')} className="text-primary-600 font-medium hover:underline">
              Forgot password?
            </button>
          </div>
        )}
        <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} type="submit" disabled={loading}
          className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 group disabled:opacity-50 shadow-lg shadow-primary-200">
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              {type === 'login' ? 'Sign In' : type === 'signup' ? 'Create Account' : 'Send Reset Link'}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </motion.button>
      </form>

      {type !== 'forgot' && (
        <>
          <div className="mt-8 relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-secondary-200" /></div>
            <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-secondary-500">Or continue with</span></div>
          </div>
          <div className="mt-6">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2 py-2.5 border border-secondary-200 rounded-xl hover:border-primary-200 transition-colors font-medium text-secondary-700 shadow-sm hover:bg-secondary-50">
              <Chrome className="w-5 h-5 text-error" /> Continue with Google
            </motion.button>
          </div>
        </>
      )}

      <p className="mt-8 text-center text-sm text-secondary-600">
        {type === 'login' ? (
          <>Don't have an account?{' '}
            <button onClick={() => onSwitch('signup')} className="text-primary-600 font-bold hover:underline">Sign up free</button></>
        ) : type === 'signup' ? (
          <>Already have an account?{' '}
            <button onClick={() => onSwitch('login')} className="text-primary-600 font-bold hover:underline">Sign in</button></>
        ) : (
          <button onClick={() => onSwitch('login')} className="text-primary-600 font-bold hover:underline">← Back to Sign In</button>
        )}
      </p>
    </div>
  );
};
