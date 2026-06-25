import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Users, Zap, Cloud, BarChart3, ShieldCheck } from 'lucide-react';

const features = [
  {
    icon: CheckCircle2,
    title: 'Task Management',
    description: 'Organize, prioritize, and track tasks with ease. Use boards, lists, and timelines to stay on top of your work.',
    color: 'bg-blue-500',
    lightColor: 'bg-blue-50',
    iconColor: 'text-blue-600',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Work together in real-time. Share files, comment on tasks, and keep everyone in the loop with instant notifications.',
    color: 'bg-primary-500',
    lightColor: 'bg-primary-50',
    iconColor: 'text-primary-600',
  },
  {
    icon: Zap,
    title: 'Reminders & Notifications',
    description: 'Set due dates and reminders on tasks. Get in-app alerts when assignments change or deadlines approach.',
    color: 'bg-warning',
    lightColor: 'bg-amber-50',
    iconColor: 'text-warning',
  },
  {
    icon: Cloud,
    title: 'Cloud-Based Access',
    description: 'Access your projects from anywhere, at any time. Your data is synced across all your devices automatically.',
    color: 'bg-success',
    lightColor: 'bg-emerald-50',
    iconColor: 'text-success',
  },
  {
    icon: BarChart3,
    title: 'Productivity Insights',
    description: 'Get detailed reports and analytics on your team\'s performance. Identify bottlenecks and optimize your workflow.',
    color: 'bg-error',
    lightColor: 'bg-rose-50',
    iconColor: 'text-error',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Authentication',
    description: 'Password hashing, JWT sessions in httpOnly cookies, and role-based team permissions for admins and members.',
    color: 'bg-info',
    lightColor: 'bg-blue-50',
    iconColor: 'text-info',
  },
];

export const Features: React.FC = () => {
  return (
    <section id="features" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl lg:text-5xl font-black text-secondary-900 tracking-tighter italic mb-6">
              Features that <span className="text-primary-600 underline decoration-primary-200 underline-offset-8">Empower</span> Your Team
            </h2>
            <p className="text-xl text-secondary-600 leading-relaxed">
              Everything you need to manage projects, collaborate with your team, and deliver results faster than ever.
            </p>
          </motion.div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="p-8 rounded-3xl border border-secondary-100 bg-white hover:border-primary-200 hover:shadow-xl hover:shadow-primary-100/50 transition-all group"
            >
              <div className={`w-14 h-14 ${feature.lightColor} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                <feature.icon className={`w-7 h-7 ${feature.iconColor}`} />
              </div>
              <h3 className="text-xl font-bold text-secondary-900 mb-4">{feature.title}</h3>
              <p className="text-secondary-600 leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
