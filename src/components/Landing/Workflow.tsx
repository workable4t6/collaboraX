import React from 'react';
import { motion } from 'motion/react';
import { UserPlus, PlusCircle, Users, Zap } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    title: 'Create Your Account',
    description: 'Sign up in seconds and set up your workspace. Invite your team members to join you.',
    color: 'bg-info',
  },
  {
    icon: PlusCircle,
    title: 'Start a Project',
    description: 'Create your first project and add tasks. Use our templates to get started quickly.',
    color: 'bg-primary-500',
  },
  {
    icon: Users,
    title: 'Collaborate in Real-time',
    description: 'Assign tasks, share files, and communicate with your team. Watch your project come to life.',
    color: 'bg-success',
  },
  {
    icon: Zap,
    title: 'Deliver Results',
    description: 'Track progress, hit milestones, and deliver high-quality results on time, every time.',
    color: 'bg-warning',
  },
];

export const Workflow: React.FC = () => {
  return (
    <section id="how-it-works" className="py-24 bg-secondary-50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl lg:text-5xl font-black text-secondary-900 tracking-tighter italic mb-6">
              How <span className="text-primary-600">CollaboraX</span> Works
            </h2>
            <p className="text-xl text-secondary-600 leading-relaxed">
              Get started in minutes and transform the way your team works together.
            </p>
          </motion.div>
        </div>

        <div className="relative">
          {/* Connecting Line (Desktop) */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-1 bg-secondary-200 -translate-y-1/2 z-0" />

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 relative z-10">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="flex flex-col items-center text-center group"
              >
                <div className={`w-20 h-20 ${step.color} rounded-3xl flex items-center justify-center mb-8 shadow-xl group-hover:scale-110 transition-transform relative`}>
                  <step.icon className="w-10 h-10 text-white" />
                  <div className="absolute -top-3 -right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center text-sm font-black text-secondary-900 shadow-lg border border-secondary-100">
                    {index + 1}
                  </div>
                </div>
                <h3 className="text-xl font-bold text-secondary-900 mb-4">{step.title}</h3>
                <p className="text-secondary-600 leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
