import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Play, CheckCircle2 } from 'lucide-react';

interface HeroProps {
  user: any;
}

export const Hero: React.FC<HeroProps> = ({ user }) => {
  return (
    <section className="relative pt-32 pb-20 overflow-hidden bg-secondary-50">
      {/* Background Blobs */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl pointer-events-none">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], x: [0, 50, 0], y: [0, -50, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-20 -left-20 w-96 h-96 bg-primary-200/30 rounded-full blur-3xl"
        />
        <motion.div 
          animate={{ scale: [1.2, 1, 1.2], x: [0, -50, 0], y: [0, 50, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/2 -right-20 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl"
        />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          {/* Content */}
          <div className="lg:w-1/2 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-100 text-primary-700 text-sm font-bold mb-6 border border-primary-200 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-primary-600 animate-pulse" />
                CollaboraX v2.0 is live!
              </span>
              <h1 className="text-5xl lg:text-7xl font-black text-secondary-900 leading-[1.1] tracking-tighter italic mb-6">
                CollaboraX – Smart, <br />
                <span className="text-primary-600">Collaborative</span> <br />
                Project Management
              </h1>
              <p className="text-xl text-secondary-600 mb-10 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Manage tasks, collaborate with teams, and boost productivity – all in one cloud-based platform.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                {user ? (
                  <Link 
                    to="/dashboard" 
                    className="w-full sm:w-auto px-10 py-4 bg-primary-600 text-white rounded-2xl font-bold text-lg hover:bg-primary-700 transition-all shadow-xl shadow-primary-200 flex items-center justify-center gap-2 group"
                  >
                    Go to Dashboard
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                ) : (
                  <>
                    <Link 
                      to="/signup" 
                      className="w-full sm:w-auto px-8 py-4 bg-primary-600 text-white rounded-2xl font-bold text-lg hover:bg-primary-700 transition-all shadow-xl shadow-primary-200 flex items-center justify-center gap-2 group"
                    >
                      Get Started Free
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                    <button
                      onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                      className="w-full sm:w-auto px-8 py-4 bg-white text-secondary-900 rounded-2xl font-bold text-lg hover:bg-secondary-50 transition-all border border-secondary-200 flex items-center justify-center gap-2 shadow-sm">
                      <Play className="w-5 h-5 text-primary-600" />
                      See Features
                    </button>
                  </>
                )}
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-secondary-500 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  No credit card required
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  Free for small teams
                </div>
              </div>
            </motion.div>
          </div>

          {/* Image Placeholder */}
          <div className="lg:w-1/2 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotate: 2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative z-10 p-4 bg-white rounded-[2.5rem] shadow-2xl border border-secondary-100"
            >
              <div className="aspect-[4/3] bg-secondary-50 rounded-[1.5rem] overflow-hidden relative group">
                <img 
                  src="https://picsum.photos/seed/dashboard/1200/900" 
                  alt="CollaboraX Dashboard" 
                  className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-primary-600/20 to-transparent" />
                
                {/* Floating UI Elements */}
                <motion.div 
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute top-10 -left-10 p-4 bg-white rounded-2xl shadow-xl border border-secondary-100 flex items-center gap-3"
                >
                  <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-secondary-900">Task Completed</p>
                    <p className="text-[10px] text-secondary-500">2m ago</p>
                  </div>
                </motion.div>

                <motion.div 
                  animate={{ y: [0, 10, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                  className="absolute bottom-10 -right-10 p-4 bg-white rounded-2xl shadow-xl border border-secondary-100 flex items-center gap-3"
                >
                  <div className="flex -space-x-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-secondary-200" />
                    ))}
                  </div>
                  <p className="text-xs font-bold text-secondary-900">+5 collaborators</p>
                </motion.div>
              </div>
            </motion.div>
            
            {/* Decorative Background Elements */}
            <div className="absolute -top-10 -right-10 w-64 h-64 bg-primary-100 rounded-full blur-3xl -z-10" />
            <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-blue-100 rounded-full blur-3xl -z-10" />
          </div>
        </div>
      </div>
    </section>
  );
};
