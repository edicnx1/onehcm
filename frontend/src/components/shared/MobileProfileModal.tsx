'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell, Eye, LogOut } from 'lucide-react';
import Image from 'next/image';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { useRouter } from 'next/navigation';

import { useEmployeeProfile } from '@/domains/employee/profile/hooks/useEmployeeProfile';

interface MobileProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileProfileModal: React.FC<MobileProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuthStore();
  const { profile } = useEmployeeProfile();
  const router = useRouter();
  const [notifEnabled, setNotifEnabled] = React.useState(false);

  const avatarUrl = user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'U')}&background=173F7A&color=fff&size=100`;

  const handleLogout = () => {
    logout();
    router.push('/login');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[2px] z-[100] md:hidden"
          />

          {/* Modal Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed bottom-0 left-0 right-0 bg-white rounded-t-[32px] z-[101] md:hidden px-6 pb-10 pt-4 shadow-2xl overflow-hidden"
          >
            {/* Close Button */}
            <div className="flex justify-end">
              <button 
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center bg-slate-50 rounded-full text-slate-400 border border-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            {/* Profile Info */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg overflow-hidden relative mb-3">
                <Image 
                  src={avatarUrl} 
                  alt="Profile" 
                  fill 
                  className="object-cover"
                />
                <div className="absolute bottom-1 right-1 w-6 h-6 bg-[#173F7A] border-2 border-white rounded-full flex items-center justify-center shadow-md">
                   <div className="w-2 h-2 bg-white rounded-full" />
                </div>
              </div>
              <h2 className="text-[18px] font-bold text-slate-900 tracking-tight leading-tight uppercase text-center">
                {profile ? `${profile.prenom} ${profile.nom}` : (user?.name || 'Utilisateur')}
              </h2>
              <p className="text-[12px] font-medium text-slate-400 mb-1">{user?.email || 'email@seeg.com'}</p>
              <p className="text-[12px] font-bold text-slate-600">
                {profile?.poste || 'Poste non défini'} - <span className="text-[#173F7A]">SEEG</span>
              </p>
            </div>

            {/* Menu Items */}
            <div className="flex flex-col gap-1 mb-6">
              <div className="flex items-center justify-between py-3 px-2 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-slate-50 rounded-lg flex items-center justify-center text-slate-500">
                    <Bell size={18} />
                  </div>
                  <span className="text-[15px] font-bold text-slate-700 tracking-tight">Notification</span>
                </div>
                <button
                  onClick={() => setNotifEnabled(!notifEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none ${notifEnabled ? 'bg-[#173F7A]' : 'bg-slate-200'}`}
                >
                  <motion.div 
                    animate={{ x: notifEnabled ? 22 : 4 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
                  />
                </button>
              </div>

              <button 
                onClick={() => { router.push('/employee/profile'); onClose(); }}
                className="flex items-center justify-between py-3 px-2 active:bg-slate-50 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Eye size={18} className="text-slate-700" />
                  <span className="text-[14px] font-bold text-slate-700 tracking-tight">Voir détails</span>
                </div>
              </button>

              <button 
                onClick={handleLogout}
                className="flex items-center justify-between py-3 px-2 active:bg-red-50 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 text-red-500">
                  <LogOut size={18} className="text-red-500" />
                  <span className="text-[14px] font-bold tracking-tight">Se déconnecter</span>
                </div>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
