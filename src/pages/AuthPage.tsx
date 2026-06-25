import React, { useState } from 'react';
import { AuthForm } from '../components/Auth/AuthForm';
import { motion, AnimatePresence } from 'motion/react';
import { Layout } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AuthPageProps {
  initialType: 'login' | 'signup' | 'forgot';
  onSuccess: (user: any) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialType, onSuccess }) => {
  const [authType, setAuthType] = useState(initialType);

  return (
    <div className="min-h-screen bg-secondary-50 flex flex-col items-center justify-center p-4">
      <Link to="/" className="mb-8 flex items-center gap-2 group">
        <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-200 group-hover:scale-110 transition-transform">
          <Layout className="text-white w-6 h-6" />
        </div>
        <h1 className="text-2xl font-black text-secondary-900 tracking-tighter italic">CollaboraX</h1>
      </Link>
      
      <AnimatePresence mode="wait">
        <motion.div
          key={authType}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          <AuthForm 
            type={authType} 
            onSwitch={setAuthType} 
            onSuccess={onSuccess} 
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
