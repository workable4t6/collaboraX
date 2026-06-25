import React from 'react';
import { Link } from 'react-router-dom';
import { Layout, Twitter, Linkedin, Github, Mail } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-secondary-950 text-white py-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Brand */}
          <div className="flex flex-col gap-6">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <Layout className="text-white w-6 h-6" />
              </div>
              <span className="text-2xl font-black text-white tracking-tighter italic">CollaboraX</span>
            </Link>
            <p className="text-secondary-400 leading-relaxed">
              The smart, collaborative project management platform for modern teams. Boost productivity and deliver results faster.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer"
                className="w-10 h-10 bg-secondary-900 rounded-xl flex items-center justify-center hover:bg-primary-600 transition-all text-secondary-400 hover:text-white" aria-label="Twitter">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"
                className="w-10 h-10 bg-secondary-900 rounded-xl flex items-center justify-center hover:bg-primary-600 transition-all text-secondary-400 hover:text-white" aria-label="LinkedIn">
                <Linkedin className="w-5 h-5" />
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer"
                className="w-10 h-10 bg-secondary-900 rounded-xl flex items-center justify-center hover:bg-primary-600 transition-all text-secondary-400 hover:text-white" aria-label="GitHub">
                <Github className="w-5 h-5" />
              </a>
              <a href="mailto:contact@collaborax.app"
                className="w-10 h-10 bg-secondary-900 rounded-xl flex items-center justify-center hover:bg-primary-600 transition-all text-secondary-400 hover:text-white" aria-label="Email">
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-lg font-bold mb-8 text-white">Platform</h4>
            <ul className="space-y-4 text-secondary-400">
              <li><Link to="/" className="hover:text-primary-400 transition-colors">Home</Link></li>
              <li><button onClick={() => scrollToSection('features')} className="hover:text-primary-400 transition-colors text-left">Features</button></li>
              <li><button onClick={() => scrollToSection('how-it-works')} className="hover:text-primary-400 transition-colors text-left">How it Works</button></li>
              <li><button onClick={() => scrollToSection('pricing')} className="hover:text-primary-400 transition-colors text-left">Pricing</button></li>
              <li><Link to="/signup" className="hover:text-primary-400 transition-colors">Get Started Free</Link></li>
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="text-lg font-bold mb-8 text-white">Company</h4>
            <ul className="space-y-4 text-secondary-400">
              <li><Link to="/about" className="hover:text-primary-400 transition-colors">About Us</Link></li>
              <li><Link to="/login" className="hover:text-primary-400 transition-colors">Sign In</Link></li>
              <li><Link to="/signup" className="hover:text-primary-400 transition-colors">Sign Up</Link></li>
              <li>
                <a href="mailto:contact@collaborax.app" className="hover:text-primary-400 transition-colors">Contact</a>
              </li>
              <li>
                <a href="mailto:kashifhassan@collaborax.app" className="hover:text-primary-400 transition-colors">
                  Support
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-lg font-bold mb-8 text-white">Legal</h4>
            <ul className="space-y-4 text-secondary-400">
              <li><Link to="/privacy" className="hover:text-primary-400 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-primary-400 transition-colors">Terms of Service</Link></li>
              <li>
                <button onClick={() => scrollToSection('pricing')} className="hover:text-primary-400 transition-colors text-left">
                  Cookie Policy
                </button>
              </li>
              <li>
                <button onClick={() => scrollToSection('features')} className="hover:text-primary-400 transition-colors text-left">
                  Security
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-12 border-t border-secondary-900 flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-secondary-500">
          <p>© {currentYear} CollaboraX. Built by Kashif Hassan & Nosheen Anayat — University of Lahore.</p>
          <div className="flex items-center gap-8">
            <Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
