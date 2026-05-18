'use client';

import React, { useEffect, useState } from 'react';
import { 
  ArrowLeft,
  Loader2,
  BellOff
} from 'lucide-react';
import { useNotificationStore } from '@/domains/employee/notifications/store/notification.store';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

import toast from 'react-hot-toast';

export default function NotificationsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(false);
  
  const { 
    notifications, 
    isLoading, 
    fetchNotifications, 
    markAsRead 
  } = useNotificationStore();

  useEffect(() => {
    fetchNotifications(filter === 'unread');
  }, [fetchNotifications, filter]);

  const toggleNotifications = () => {
    const newState = !isNotificationsEnabled;
    setIsNotificationsEnabled(newState);
    toast.success(newState ? 'Notifications activées' : 'Notifications désactivées');
  };

  const filteredNotifications = notifications;

  const handleMarkAsRead = async (id: string) => {
    await markAsRead(id);
  };

  return (
    <div className="flex flex-col min-h-screen bg-white font-sans pb-10">
      <div className="px-6 py-8">
        {/* Back Button */}
        <button 
          onClick={() => router.back()} 
          className="flex items-center gap-3 mb-8 group active:scale-95 transition-transform"
        >
          <ArrowLeft size={20} className="text-slate-900" strokeWidth={2.5} />
          <span className="text-[15px] font-medium text-slate-800">Retour</span>
        </button>

        {/* Header Title with Toggle */}
        <div className="flex items-center gap-4 mb-6">
          <h1 className="text-[28px] font-black text-slate-900 tracking-tight">Notifications</h1>
          
          {/* Custom Toggle Switch to match image exactly */}
          <button 
            onClick={toggleNotifications}
            className={`relative inline-flex h-[26px] w-[50px] shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none ${isNotificationsEnabled ? 'bg-[#173F7A]' : 'bg-[#C4C4C4]'}`}
          >
            <motion.span
              animate={{ x: isNotificationsEnabled ? 26 : 2 }}
              className="pointer-events-none block h-[22px] w-[22px] rounded-full bg-white shadow-sm ring-0"
            />
          </button>
        </div>

        {/* Tabs Filter */}
        <div className="flex gap-8 mb-10">
          <button 
            onClick={() => setFilter('all')}
            className={`text-[17px] font-bold transition-colors ${filter === 'all' ? 'text-slate-900' : 'text-slate-400'}`}
          >
            Tout
          </button>
          <button 
            onClick={() => setFilter('unread')}
            className={`text-[17px] font-bold transition-colors ${filter === 'unread' ? 'text-slate-900' : 'text-slate-400'}`}
          >
            Non lu
          </button>
        </div>

        {/* Notifications List */}
        <div className="space-y-8">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center gap-4">
              <Loader2 className="w-10 h-10 text-[#173F7A] animate-spin" />
              <p className="text-slate-400 text-[14px] font-medium">Chargement...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="py-20 flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                <BellOff size={32} />
              </div>
              <p className="text-slate-400 text-[15px] font-medium">Aucune notification</p>
            </div>
          ) : (
            filteredNotifications.map((notif) => (
              <div 
                key={notif.id} 
                onClick={() => !notif.isRead && handleMarkAsRead(notif.id)}
                className="flex items-center justify-between group active:scale-[0.98] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-5 flex-1 min-w-0">
                  {/* SEEG Branded Avatar */}
                  <div className="w-[60px] h-[60px] rounded-full bg-[#173F7A] flex flex-col items-center justify-center shrink-0 overflow-hidden relative shadow-sm border border-slate-100">
                    <div className="flex flex-col items-center pt-1.5">
                      {/* Person Silhouette */}
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12Z" fill="white" fillOpacity="0.9"/>
                        <path d="M12 14C8.13401 14 5 17.134 5 21H19C19 17.134 15.866 14 12 14Z" fill="white" fillOpacity="0.9"/>
                      </svg>
                      <span className="text-[8px] text-white font-black tracking-widest mt-0.5">SEEG</span>
                    </div>
                  </div>

                  <div className="flex flex-col min-w-0">
                    <h4 className="text-[16px] font-bold text-slate-900 leading-tight mb-0.5">
                      {notif.title || 'Admin SEEG'}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium leading-tight mb-1 truncate">
                      {notif.message}
                    </p>
                    <span className="text-[11px] font-bold text-[#173F7A]/70">
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: false, locale: fr }).replace('environ ', '')}
                    </span>
                  </div>
                </div>
                
                <div className="shrink-0 ml-4">
                  <div className={`w-3 h-3 rounded-full ${!notif.isRead ? 'bg-[#173F7A]' : 'bg-[#C4C4C4]'}`} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
