import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Zap, ArrowRight, Shield, ChevronRight, Loader2 } from 'lucide-react';

const PLANS: Record<string, { name: string; monthly: number; annual: number; features: string[] }> = {
  pro: {
    name: 'Pro',
    monthly: 9,
    annual: 7,
    features: ['Up to 15 members', 'Unlimited tasks', 'All views (Kanban, Calendar, Graph)', 'AI task suggestions', 'File sharing 5GB', 'Real-time notifications', 'Priority support'],
  },
  business: {
    name: 'Business',
    monthly: 29,
    annual: 22,
    features: ['Unlimited members', 'Unlimited tasks & storage', 'Custom integrations', 'Admin analytics', 'SLA support', 'Onboarding assistance'],
  },
};

const PAYMENT_METHODS = [
  {
    id: 'jazzcash',
    label: 'JazzCash',
    logo: '🟠',
    color: 'border-orange-300 bg-orange-50',
    active: 'border-orange-500 bg-orange-50 ring-2 ring-orange-200',
    fields: ['Mobile Number (03XX-XXXXXXX)', 'JazzCash PIN'],
  },
  {
    id: 'easypaisa',
    label: 'EasyPaisa',
    logo: '🟢',
    color: 'border-green-300 bg-green-50',
    active: 'border-green-500 bg-green-50 ring-2 ring-green-200',
    fields: ['Mobile Number (03XX-XXXXXXX)', 'EasyPaisa PIN'],
  },
  {
    id: 'bank',
    label: 'Bank Transfer',
    logo: '🏦',
    color: 'border-blue-300 bg-blue-50',
    active: 'border-blue-500 bg-blue-50 ring-2 ring-blue-200',
    fields: ['Bank Name', 'Account Number', 'Account Holder Name'],
  },
];

export const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const planKey = (searchParams.get('plan') || 'business') as keyof typeof PLANS;
  const plan = PLANS[planKey] || PLANS.business;
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const price = billing === 'annual' ? plan.annual : plan.monthly;

  const [payMethod, setPayMethod] = useState('jazzcash');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState(false);
  const [paid, setPaid] = useState(false);

  const method = PAYMENT_METHODS.find(m => m.id === payMethod)!;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    await new Promise(r => setTimeout(r, 2200));
    setProcessing(false);
    setPaid(true);
  };

  if (paid) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-success/5 via-white to-primary-50 flex items-center justify-center p-6">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-3xl border-2 border-success/30 shadow-2xl p-10 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-5">
            <Check className="w-10 h-10 text-success" />
          </div>
          <h2 className="text-2xl font-black text-secondary-900 mb-2">Payment Successful!</h2>
          <p className="text-secondary-500 mb-2">
            Your <strong>{plan.name}</strong> plan is now active.
          </p>
          <p className="text-secondary-400 text-sm mb-8">
            Now create your admin account to get started. You can add your team members from the Team section.
          </p>
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => navigate(`/signup?plan=${planKey}`)}
            className="w-full py-4 bg-primary-600 text-white font-black rounded-2xl hover:bg-primary-700 flex items-center justify-center gap-2 transition-colors shadow-lg shadow-primary-100"
          >
            Create Admin Account <ArrowRight className="w-5 h-5" />
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 flex flex-col">
      {/* Navbar */}
      <nav className="bg-white border-b border-secondary-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-black text-xl text-secondary-900">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            CollaboraX
          </Link>
          <div className="flex items-center gap-1 text-xs text-secondary-400">
            <Shield className="w-4 h-4" /> Secure Checkout
          </div>
        </div>
      </nav>

      <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-10">
        <div className="grid lg:grid-cols-2 gap-8 items-start">

          {/* Left — Plan summary */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-2xl font-black text-secondary-900 mb-6">Order Summary</h1>

            {/* Billing toggle */}
            <div className="flex gap-2 mb-6">
              {(['monthly', 'annual'] as const).map(b => (
                <button key={b} onClick={() => setBilling(b)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all border ${
                    billing === b ? 'bg-secondary-900 text-white border-secondary-900' : 'bg-white border-secondary-200 text-secondary-500'
                  }`}>
                  {b === 'annual' ? 'Annual (save 20%)' : 'Monthly'}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-secondary-200 p-6 mb-4">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-primary-600 mb-1">{plan.name} Plan</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-secondary-900">${price}</span>
                    <span className="text-secondary-400 text-sm">/month</span>
                  </div>
                  {billing === 'annual' && (
                    <p className="text-xs text-success font-bold mt-0.5">Billed annually — ${price * 12}/yr</p>
                  )}
                </div>
                <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center">
                  <Zap className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="space-y-2.5 border-t border-secondary-100 pt-4">
                {plan.features.map(f => (
                  <div key={f} className="flex items-center gap-2.5">
                    <div className="w-4 h-4 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0">
                      <Check className="w-2.5 h-2.5 text-success" />
                    </div>
                    <span className="text-sm text-secondary-600">{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 text-sm text-secondary-600">
              <p className="font-bold text-secondary-800 mb-1">What happens after payment?</p>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">1</span> You create your Admin account</div>
                <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">2</span> Add team members from the Team page</div>
                <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">3</span> Share their login credentials with them</div>
              </div>
            </div>
          </motion.div>

          {/* Right — Payment form */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <h2 className="text-2xl font-black text-secondary-900 mb-6">Payment Method</h2>

            {/* Method selector */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {PAYMENT_METHODS.map(m => (
                <button key={m.id} type="button" onClick={() => setPayMethod(m.id)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-sm font-bold ${
                    payMethod === m.id ? m.active : m.color
                  }`}>
                  <span className="text-2xl">{m.logo}</span>
                  <span className="text-[11px]">{m.label}</span>
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.form
                key={payMethod}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handlePay}
                className="bg-white rounded-2xl border border-secondary-200 p-6 space-y-4"
              >
                <div className="flex items-center gap-3 pb-4 border-b border-secondary-100">
                  <span className="text-2xl">{method.logo}</span>
                  <div>
                    <p className="font-bold text-secondary-900">{method.label}</p>
                    <p className="text-xs text-secondary-400">Enter your {method.label} details below</p>
                  </div>
                </div>

                {method.fields.map(field => (
                  <div key={field}>
                    <label className="text-xs font-bold text-secondary-500 uppercase tracking-wider block mb-1.5">
                      {field}
                    </label>
                    <input
                      type={field.toLowerCase().includes('pin') ? 'password' : 'text'}
                      required
                      placeholder={field}
                      value={fields[field] || ''}
                      onChange={e => setFields(prev => ({ ...prev, [field]: e.target.value }))}
                      className="w-full px-4 py-3 bg-secondary-50 border border-secondary-200 rounded-xl text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10"
                    />
                  </div>
                ))}

                <div className="border-t border-secondary-100 pt-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-secondary-500">{plan.name} Plan ({billing})</span>
                    <span className="font-bold">${price}/mo</span>
                  </div>
                  {billing === 'annual' && (
                    <div className="flex justify-between text-xs text-success mb-1">
                      <span>Annual discount</span><span>-20%</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-secondary-900 text-base mt-2 pt-2 border-t border-secondary-100">
                    <span>Total due today</span>
                    <span>${billing === 'annual' ? price * 12 : price}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full py-4 bg-primary-600 text-white font-black rounded-2xl hover:bg-primary-700 disabled:opacity-70 flex items-center justify-center gap-2 transition-colors shadow-lg shadow-primary-100"
                >
                  {processing
                    ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing Payment...</>
                    : <>Pay ${billing === 'annual' ? price * 12 : price} via {method.label} <ChevronRight className="w-5 h-5" /></>}
                </button>

                <div className="flex items-center justify-center gap-4 text-xs text-secondary-400 pt-1">
                  <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" /> Secure payment</span>
                  <span>•</span>
                  <span>256-bit encryption</span>
                </div>
              </motion.form>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
