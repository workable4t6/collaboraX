import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Zap, ArrowRight, Shield, Clock } from 'lucide-react';

const TRIAL_FEATURES = [
  'Up to 15 team members',
  'Unlimited tasks',
  'All views: Kanban, Calendar, Graph, Timeline',
  'Advanced analytics & productivity score',
  'AI task suggestions (Gemini)',
  'File sharing up to 5 GB',
  'Private 1-on-1 team chat',
  'Real-time bell notifications',
  'Priority email support',
];

export const TrialPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex flex-col">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto w-full">
        <Link to="/" className="flex items-center gap-2 font-black text-xl text-secondary-900">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          CollaboraX
        </Link>
        <Link to="/login" className="text-sm font-bold text-secondary-500 hover:text-secondary-900 transition-colors">
          Already have an account? Log in →
        </Link>
      </nav>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-2xl w-full">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary-100 text-primary-700 text-xs font-black uppercase tracking-widest rounded-full mb-4">
              <Clock className="w-3.5 h-3.5" /> 7-Day Free Trial
            </span>
            <h1 className="text-4xl font-black text-secondary-900 tracking-tight mb-3">
              Try Pro — free for 7 days
            </h1>
            <p className="text-secondary-500 text-lg">
              No payment required. No credit card. Cancel anytime.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-3xl border-2 border-primary-200 shadow-2xl shadow-primary-100 p-8 mb-6"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-primary-600 mb-1">Pro Plan</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-secondary-900">$9</span>
                  <span className="text-secondary-400">/month after trial</span>
                </div>
              </div>
              <div className="text-right">
                <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-200">
                  <Zap className="w-7 h-7 text-white" />
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-8">
              {TRIAL_FEATURES.map(f => (
                <div key={f} className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-success" />
                  </div>
                  <span className="text-sm text-secondary-700">{f}</span>
                </div>
              ))}
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
              onClick={() => navigate('/signup?plan=pro&trial=true')}
              className="w-full py-4 bg-primary-600 text-white font-black text-base rounded-2xl hover:bg-primary-700 flex items-center justify-center gap-2 shadow-lg shadow-primary-200 transition-colors"
            >
              Start My Free Trial <ArrowRight className="w-5 h-5" />
            </motion.button>

            <div className="flex items-center justify-center gap-6 mt-5 text-xs text-secondary-400">
              <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> No card needed</span>
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> 7 days free</span>
              <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Cancel anytime</span>
            </div>
          </motion.div>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="text-center text-xs text-secondary-400">
            After the trial ends your account stays active on the <strong>Free plan</strong> — no charges ever without your consent.
            <br />Want the Business plan instead?{' '}
            <Link to="/checkout?plan=business" className="text-primary-600 font-bold hover:underline">View Business pricing →</Link>
          </motion.p>
        </div>
      </div>
    </div>
  );
};
