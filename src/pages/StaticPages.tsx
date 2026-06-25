import React from 'react';
import { Link } from 'react-router-dom';
import { Layout, ArrowLeft, Shield, FileText } from 'lucide-react';

const PageShell: React.FC<{ title: string; icon: React.ElementType; children: React.ReactNode }> = ({ title, icon: Icon, children }) => (
  <div className="min-h-screen bg-secondary-50">
    <nav className="bg-white border-b border-secondary-200 px-6 py-4 flex items-center gap-4">
      <Link to="/" className="flex items-center gap-2 group">
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
          <Layout className="text-white w-5 h-5" />
        </div>
        <span className="font-black text-xl tracking-tighter italic text-secondary-900">CollaboraX</span>
      </Link>
      <Link to="/" className="ml-auto flex items-center gap-2 text-sm font-bold text-secondary-500 hover:text-primary-600 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Home
      </Link>
    </nav>
    <div className="max-w-3xl mx-auto px-6 py-16">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-primary-100 rounded-2xl flex items-center justify-center">
          <Icon className="w-6 h-6 text-primary-600" />
        </div>
        <h1 className="text-3xl font-bold text-secondary-900">{title}</h1>
      </div>
      <div className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-8 prose prose-secondary max-w-none">
        {children}
      </div>
    </div>
  </div>
);

export const PrivacyPolicy: React.FC = () => (
  <PageShell title="Privacy Policy" icon={Shield}>
    <p className="text-secondary-500 text-sm mb-6">Last updated: January 2025</p>
    {[
      { h: 'Information We Collect', p: 'We collect information you provide directly to us when you create an account, such as your name, email address, and password. We also collect information about how you use our services, including tasks you create, team interactions, and activity logs.' },
      { h: 'How We Use Your Information', p: 'We use the information we collect to provide, maintain, and improve our services, process transactions, send notifications and reminders, and communicate with you about updates or support.' },
      { h: 'Data Security', p: 'We implement industry-standard security measures including bcrypt password hashing, JWT authentication with httpOnly cookies, and HTTPS encryption in production. Your data is stored securely on MongoDB Atlas with access controls.' },
      { h: 'Data Sharing', p: 'We do not sell, trade, or otherwise transfer your personal information to outside parties. We do not display advertisements or share your data with advertising networks.' },
      { h: 'Cookies', p: 'We use httpOnly cookies solely for authentication purposes. These cookies are essential for the service to function and cannot be disabled. We do not use tracking or analytics cookies.' },
      { h: 'Your Rights', p: 'You may access, update, or delete your personal information at any time through the Settings page. You may also contact us to request account deletion and removal of all associated data.' },
      { h: 'Contact Us', p: 'If you have questions about this Privacy Policy, please contact us at: contact@collaborax.app' },
    ].map(({ h, p }) => (
      <div key={h} className="mb-6">
        <h2 className="text-lg font-bold text-secondary-900 mb-2">{h}</h2>
        <p className="text-secondary-600 leading-relaxed">{p}</p>
      </div>
    ))}
  </PageShell>
);

export const TermsOfService: React.FC = () => (
  <PageShell title="Terms of Service" icon={FileText}>
    <p className="text-secondary-500 text-sm mb-6">Last updated: January 2025</p>
    {[
      { h: 'Acceptance of Terms', p: 'By accessing and using CollaboraX, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service.' },
      { h: 'Use of Service', p: 'CollaboraX is a project and task management platform. You may use it for lawful purposes only. You may not use the service to violate any laws, infringe intellectual property rights, or harm other users.' },
      { h: 'Account Responsibility', p: 'You are responsible for maintaining the confidentiality of your account credentials. You are responsible for all activities that occur under your account. Notify us immediately of any unauthorized access.' },
      { h: 'Free and Paid Plans', p: 'CollaboraX offers a free tier with limited features and paid plans with additional capabilities. Paid subscriptions are billed in advance and are non-refundable except where required by law.' },
      { h: 'Data Ownership', p: 'You retain ownership of all content and data you create within CollaboraX. We do not claim ownership of your tasks, projects, or files. You grant us a limited license to store and display your content to provide the service.' },
      { h: 'Service Availability', p: 'We strive for 99.9% uptime but do not guarantee uninterrupted service. We are not liable for any losses resulting from service downtime or data loss, though we take all reasonable precautions.' },
      { h: 'Termination', p: 'You may terminate your account at any time through Settings. We reserve the right to suspend accounts that violate these terms. Upon termination, your data will be deleted within 30 days.' },
      { h: 'Contact', p: 'Questions about these Terms? Contact us at: contact@collaborax.app' },
    ].map(({ h, p }) => (
      <div key={h} className="mb-6">
        <h2 className="text-lg font-bold text-secondary-900 mb-2">{h}</h2>
        <p className="text-secondary-600 leading-relaxed">{p}</p>
      </div>
    ))}
  </PageShell>
);

export const AboutPage: React.FC = () => (
  <PageShell title="About CollaboraX" icon={Layout}>
    <div className="mb-6">
      <h2 className="text-lg font-bold text-secondary-900 mb-2">Our Mission</h2>
      <p className="text-secondary-600 leading-relaxed">CollaboraX was built to solve a real problem: teams struggling with task visibility, missed deadlines, and scattered communication. We set out to build a clean, powerful, and affordable alternative to bloated project management tools.</p>
    </div>
    <div className="mb-6">
      <h2 className="text-lg font-bold text-secondary-900 mb-2">The Project</h2>
      <p className="text-secondary-600 leading-relaxed">CollaboraX is a Final Year Project developed at the University of Lahore under the supervision of Sir Abdul Ghaffar. It is built with a modern tech stack — React, TypeScript, Node.js, Express, and MongoDB — and features AI-powered task suggestions powered by Google Gemini.</p>
    </div>
    <div className="mb-6">
      <h2 className="text-lg font-bold text-secondary-900 mb-2">The Team</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        {[
          { name: 'Kashif Hassan', id: '70136199', email: '70136199@student.uol.edu.pk', role: 'Full Stack Developer' },
          { name: 'Nosheen Anayat', id: '70135992', email: '70135992@student.uol.edu.pk', role: 'Full Stack Developer' },
        ].map(m => (
          <div key={m.id} className="p-4 bg-secondary-50 rounded-xl border border-secondary-200">
            <div className="w-12 h-12 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-lg mb-3">
              {m.name.charAt(0)}
            </div>
            <p className="font-bold text-secondary-900">{m.name}</p>
            <p className="text-sm text-secondary-500">{m.role}</p>
            <p className="text-xs text-secondary-400 mt-1">ID: {m.id}</p>
            <a href={`mailto:${m.email}`} className="text-xs text-primary-600 hover:underline">{m.email}</a>
          </div>
        ))}
      </div>
    </div>
    <div className="mb-6">
      <h2 className="text-lg font-bold text-secondary-900 mb-2">Supervisor</h2>
      <p className="text-secondary-600">Sir Abdul Ghaffar — University of Lahore</p>
    </div>
    <div className="mt-8">
      <Link to="/signup" className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-200">
        Get Started Free →
      </Link>
    </div>
  </PageShell>
);
