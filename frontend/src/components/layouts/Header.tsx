'use client';

import {
  useNotificationStore,
  usePayrollCycleStore,
} from '@/domains/paie/cycles/store';
import { PayrollNotification } from '@/domains/paie/cycles/types/payroll';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import clsx from 'clsx';
import { Bell, ChevronDown, LogOut, Settings } from 'lucide-react';
import Image from 'next/image';
import React, { useState } from 'react';

const getPerfil = (role: UserRole): string => {
  const descriptions: Partial<Record<UserRole, string>> = {
    [UserRole.ADMIN_SIRH]:        'Administrateur système',
    [UserRole.CHEF_SECTEUR]:      'Transmet les données RIA/AE',
    [UserRole.CORRESPONDANT_RH]:  'Effectue la saisie EVA',
    [UserRole.GESTIONNAIRE_PAIE]: 'Exécute le moteur de paie',
    [UserRole.CHEF_SERVICE_PAIE]: 'Approuve et signe les bulletins',
    [UserRole.DFC]:               'Gère les virements bancaires',
    [UserRole.DSI]:               'Gestion des systèmes d\'information',
    [UserRole.EMPLOYE]:           'Consulte son espace personnel',
  };
  return descriptions[role] ?? role;
};

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'Gestion de Paie',
  subtitle = 'CNXOne Paie - SEEG',
}) => {
  const { currentUser, currentRole, switchRole } = useAuthStore();
  const { notifications } = useNotificationStore();
  const { currentCycle } = usePayrollCycleStore();
  const [isRoleOpen, setIsRoleOpen] = useState(false);

  const unreadCount = notifications.filter(
    (n: PayrollNotification) => !n.read
  ).length;

  const roles: UserRole[] = [
    UserRole.ADMIN_SIRH,
    UserRole.CHEF_SECTEUR,
    UserRole.CORRESPONDANT_RH,
    UserRole.GESTIONNAIRE_PAIE,
    UserRole.CHEF_SERVICE_PAIE,
    UserRole.DFC,
    UserRole.DSI,
    UserRole.EMPLOYE,
  ];

  const roleLabels: Partial<Record<UserRole, string>> = {
    [UserRole.ADMIN_SIRH]:        'Admin SIRH',
    [UserRole.CHEF_SECTEUR]:      'Chef de Secteur',
    [UserRole.CORRESPONDANT_RH]:  'Correspondant RH',
    [UserRole.GESTIONNAIRE_PAIE]: 'Gestionnaire Paie',
    [UserRole.CHEF_SERVICE_PAIE]: 'Chef Service Paie',
    [UserRole.DFC]:               'DFC',
    [UserRole.DSI]:               'DSI',
    [UserRole.EMPLOYE]:           'Employé',
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          {/* Left Section - Title */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
            {currentCycle && (
              <p className="text-xs text-emerald-600 font-semibold mt-1">
                Cycle: {currentCycle.month}/{currentCycle.year} -{' '}
                {currentCycle.status.toUpperCase()}
              </p>
            )}
          </div>

          {/* Right Section - Actions */}
          <div className="flex items-center gap-4">
            {/* Notifications */}
            <button
              className={clsx(
                'relative p-2 rounded-lg transition-colors',
                unreadCount > 0
                  ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                  : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Settings */}
            <button className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              <Settings size={20} />
            </button>

            {/* Role Selector - IMPORTANT FOR TESTING */}
            <div className="relative">
              <button
                onClick={() => setIsRoleOpen(!isRoleOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-lg hover:shadow-lg transition-all font-medium text-sm"
              >
                <Image
                  src={
                    currentUser?.avatar || '/assets/images/logo/logo-seeg.png'
                  }
                  alt={currentUser?.name || 'Avatar'}
                  width={24}
                  height={24}
                  className="w-6 h-6 rounded-full"
                />
                <span>
                  {currentRole ? roleLabels[currentRole as UserRole] : ''}
                </span>
                <ChevronDown
                  size={16}
                  className={clsx(
                    'transition-transform',
                    isRoleOpen && 'rotate-180'
                  )}
                />
              </button>

              {/* Role Dropdown */}
              {isRoleOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-lg shadow-xl z-50">
                  <div className="p-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-600 px-3 py-2">
                      SÉLECTIONNER UN PROFIL
                    </p>
                  </div>
                  <div className="space-y-1 p-2">
                    {roles.map((role) => (
                      <button
                        key={role}
                        onClick={() => {
                          switchRole(role);
                          setIsRoleOpen(false);
                        }}
                        className={clsx(
                          'w-full text-left px-4 py-3 rounded-lg transition-colors text-sm font-medium',
                          currentRole === role
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'text-slate-700 hover:bg-slate-50'
                        )}
                      >
                        <div className="font-semibold">{roleLabels[role]}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          {getPerfil(role)}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-slate-100 p-2">
                    <button className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-medium text-sm transition-colors">
                      <LogOut size={14} />
                      Déconnexion
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;