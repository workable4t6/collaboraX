import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Zap } from 'lucide-react';

const PLANS = [
  {
    name: 'Free',
    price: { monthly: 0, annual: 0 },
    description: 'Full app access for individuals and small teams (demo — all features included).',
    cta: 'Get Started Free',
    ctaLink: '/signup',
    featured: false,
    features: ['Up to 3 team members', '50 tasks per workspace', 'Kanban & list views', 'Basic notifications', 'Email support'],
    missing: ['Analytics dashboard', 'AI suggestions', 'File sharing', 'Priority support'],
  },
  {
    name: 'Pro',
    price: { monthly: 9, annual: 7 },
    description: 'For growing teams that need more power and collaboration.',
    cta: 'Start Free Trial',
    ctaLink: '/trial',
    featured: true,
    badge: 'Most Popular',
    features: ['Up to 15 team members', 'Unlimited tasks', 'All views (Kanban, Calendar, Graph)', 'Advanced analytics', 'AI task suggestions', 'File sharing (5GB)', 'Real-time notifications', 'Priority email support'],
    missing: ['Custom integrations', 'SSO / SAML'],
  },
  {
    name: 'Business',
    price: { monthly: 29, annual: 22 },
    description: 'For larger teams and organizations that need full control.',
    cta: 'Buy Now',
    ctaLink: '/checkout?plan=business',
    featured: false,
    features: ['Unlimited team members', 'Unlimited tasks & storage', 'All Pro features', 'Custom integrations (Slack, GitHub)', 'Role-based access control', 'Admin analytics & audit logs', 'SLA-backed support', 'Onboarding assistance'],
    missing: [],
  },
];

export const Pricing: React.FC = () => {
  const [annual, setAnnual] = useState(false);

  return (
    <section id="pricing" className="py-24 bg-secondary-50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
            <h2 className="text-4xl lg:text-5xl font-black text-secondary-900 tracking-tighter italic mb-4">
              Simple, <span className="text-primary-600">Transparent</span> Pricing
            </h2>
            <p className="text-xl text-secondary-600 mb-8">Start free. Scale as you grow. No hidden fees.</p>

            {/* Toggle */}
            <div className="inline-flex items-center gap-3 bg-white border border-secondary-200 rounded-2xl p-1.5 shadow-sm">
              <button onClick={() => setAnnual(false)}
                className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${!annual ? 'bg-secondary-900 text-white shadow' : 'text-secondary-500 hover:text-secondary-900'}`}>
                Monthly
              </button>
              <button onClick={() => setAnnual(true)}
                className={`px-5 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${annual ? 'bg-secondary-900 text-white shadow' : 'text-secondary-500 hover:text-secondary-900'}`}>
                Annual
                <span className="text-[10px] font-black px-1.5 py-0.5 bg-success/20 text-success rounded-full">-20%</span>
              </button>
            </div>
          </motion.div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 items-start">
          {PLANS.map((plan, idx) => (
            <motion.div key={plan.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: idx * 0.1 }}
              className={`relative bg-white rounded-3xl border-2 p-8 ${plan.featured ? 'border-primary-500 shadow-2xl shadow-primary-100 scale-105' : 'border-secondary-100 shadow-sm'}`}>

              {plan.featured && plan.badge && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="flex items-center gap-1.5 px-4 py-1.5 bg-primary-600 text-white text-xs font-black rounded-full shadow-lg shadow-primary-200">
                    <Zap className="w-3 h-3" />{plan.badge}
                  </span>
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-black text-secondary-900 mb-2">{plan.name}</h3>
                <p className="text-secondary-500 text-sm leading-relaxed">{plan.description}</p>
              </div>

              <div className="mb-8">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-secondary-900">
                    ${annual ? plan.price.annual : plan.price.monthly}
                  </span>
                  {plan.price.monthly > 0 && <span className="text-secondary-400 font-medium">/mo</span>}
                </div>
                {plan.price.monthly === 0 && <span className="text-secondary-400 text-sm font-medium">Free forever</span>}
                {plan.price.monthly > 0 && annual && (
                  <p className="text-xs text-success font-bold mt-1">Billed annually — save ${(plan.price.monthly - plan.price.annual) * 12}/yr</p>
                )}
              </div>

              <Link to={plan.ctaLink}>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all mb-8 ${
                    plan.featured ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-200' : 'bg-secondary-900 text-white hover:bg-secondary-800'
                  }`}>
                  {plan.cta}
                </motion.button>
              </Link>

              <div className="space-y-3">
                {plan.features.map(f => (
                  <div key={f} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-success" />
                    </div>
                    <span className="text-sm text-secondary-700">{f}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="mt-16 text-center">
          <p className="text-secondary-500 text-sm">Pricing shown for illustration. This university project includes all features at no cost.</p>
          <p className="text-secondary-400 text-xs mt-2">University & nonprofit discounts available — <a href="mailto:hello@collaborax.io" className="text-primary-600 hover:underline font-medium">contact us</a></p>
        </motion.div>
      </div>
    </section>
  );
};
