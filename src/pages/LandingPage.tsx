import React from 'react';
import { Navbar } from '../components/Landing/Navbar';
import { Hero } from '../components/Landing/Hero';
import { Features } from '../components/Landing/Features';
import { Workflow } from '../components/Landing/Workflow';
import { Pricing } from '../components/Landing/Pricing';
import { Testimonials } from '../components/Landing/Testimonials';
import { Footer } from '../components/Landing/Footer';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

interface LandingPageProps { user: any; }

export const LandingPage: React.FC<LandingPageProps> = ({ user }) => {
  return (
    <div className="min-h-screen bg-white selection:bg-primary-100 selection:text-primary-900">
      <Navbar user={user} />
      <main>
        <Hero user={user} />
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1 }}>
          <Features />
        </motion.div>
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1 }}>
          <Workflow />
        </motion.div>
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1 }}>
          <Pricing />
        </motion.div>
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1 }}>
          <Testimonials />
        </motion.div>
        <section className="py-24 bg-primary-600 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary-700 to-transparent opacity-50" />
          <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
            <h2 className="text-4xl lg:text-5xl font-black text-white tracking-tighter italic mb-8">
              Ready to <span className="underline decoration-primary-300 underline-offset-8">Transform</span> Your Team?
            </h2>
            <p className="text-xl text-primary-100 mb-12 max-w-2xl mx-auto">
              Join thousands of teams who are already using CollaboraX to deliver results faster.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {user ? (
                <Link to="/dashboard" className="w-full sm:w-auto px-10 py-5 bg-white text-primary-600 rounded-2xl font-black text-xl hover:bg-secondary-50 transition-all shadow-2xl shadow-primary-900/20">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="w-full sm:w-auto px-10 py-5 bg-white text-primary-600 rounded-2xl font-black text-xl hover:bg-secondary-50 transition-all shadow-2xl shadow-primary-900/20">
                    Get Started Free
                  </Link>
                  <Link to="/login" className="w-full sm:w-auto px-10 py-5 bg-primary-700 text-white rounded-2xl font-black text-xl hover:bg-primary-800 transition-all border border-primary-500 shadow-xl shadow-primary-900/10">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};
