'use client';

import React from 'react';
import { GripVertical, Bell } from 'lucide-react';
import Image from 'next/image';
import { useUiStore } from '@/domains/shared/uiStore';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { MobileProfileModal } from './MobileProfileModal';

import Link from 'next/link';

interface MobileHeaderProps {
  title: string;
  subtitle?: string;
  leftAction?: React.ReactNode;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({ title, subtitle, leftAction }) => {
  const { setSidebarOpen } = useUiStore();
  const { user } = useAuthStore();
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);

  const avatarUrl = user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'U')}&background=173F7A&color=fff&size=80`;

  return (
    <>
      <div className="md:hidden bg-[#173F7A] pt-12 pb-6 px-6 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            {leftAction || (
              <button onClick={() => setSidebarOpen(true)} className="p-1 -ml-1 hover:bg-white/10 rounded-lg transition-colors">
                <GripVertical className="text-white/80" size={20} />
              </button>
            )}
            <div className="flex flex-col">
              <h1 className="text-[18px] font-bold text-white tracking-tight leading-tight">{title}</h1>
              {subtitle && <p className="text-[11px] font-medium text-white/60 tracking-tight">{subtitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/employee/notifications" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white relative active:scale-95 transition-transform">
              <Bell size={18} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-[#173F7A]" />
            </Link>
            <div 
              className="w-9 h-9 rounded-full bg-slate-300 border-2 border-white/20 overflow-hidden shadow-sm relative cursor-pointer active:scale-95 transition-transform"
              onClick={() => setIsProfileOpen(true)}
            >
              <Image 
                src={avatarUrl} 
                alt="Profile" 
                fill
                sizes="36px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
      <MobileProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </>
  );
};
