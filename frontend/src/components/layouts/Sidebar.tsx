'use client';

import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import {
  BarChart3,
  CheckCircle2,
  CreditCard,
  FileText,
  LogOut,
  Users,
  Zap,
} from 'lucide-react';
import Image from 'next/image';
import React from 'react';

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  href: string;
  badge?: string;
}

interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
  badge?: string;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, href, badge }) => (
  <a
    href={href}
    className="flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 text-slate-300 hover:bg-slate-700 hover:text-white"
  >
    <span className="w-5 h-5">{icon}</span>
    <span className="text-sm font-medium">{label}</span>
    {badge && (
      <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">
        {badge}
      </span>
    )}
  </a>
);

const getRoleNavItems = (role: UserRole): NavItem[] => {
  const baseItems = [
    {
      icon: <BarChart3 size={18} />,
      label: 'Dashboard',
      href: '#dashboard',
    },
  ];

  switch (role) {
    case UserRole.CHEF_SECTEUR:
      return [
        ...baseItems,
        { icon: <Users size={18} />, label: 'Mon Secteur', href: '#sector' },
        {
          icon: <FileText size={18} />,
          label: 'Transmission RIA',
          href: '#transmission',
        },
        { icon: <CheckCircle2 size={18} />, label: 'Statut', href: '#status' },
      ];

    case UserRole.CORRESPONDANT_RH:
      return [
        ...baseItems,
        { icon: <Users size={18} />, label: 'Employés', href: '#employees' },
        {
          icon: <CreditCard size={18} />,
          label: 'Saisie EVA',
          href: '#eva',
          badge: '3',
        },
        { icon: <Zap size={18} />, label: 'Validation', href: '#validation' },
        { icon: <FileText size={18} />, label: 'Rapports', href: '#reports' },
      ];

    case UserRole.GESTIONNAIRE_PAIE:
      return [
        ...baseItems,
        { icon: <Zap size={18} />, label: 'Moteur Paie', href: '#engine' },
        {
          icon: <CheckCircle2 size={18} />,
          label: 'Pré-bulletins',
          href: '#prebulletins',
          badge: '5',
        },
        {
          icon: <CreditCard size={18} />,
          label: 'Contrôle',
          href: '#control',
        },
        { icon: <FileText size={18} />, label: 'Rejets', href: '#rejections' },
      ];

    case UserRole.CHEF_SERVICE_PAIE:
      return [
        ...baseItems,
        {
          icon: <CheckCircle2 size={18} />,
          label: 'Approbations',
          href: '#approvals',
          badge: '2',
        },
        {
          icon: <CreditCard size={18} />,
          label: 'Bulletins Final',
          href: '#final',
        },
        {
          icon: <FileText size={18} />,
          label: 'Signatures',
          href: '#signatures',
        },
      ];

    case UserRole.DFC:
      return [
        ...baseItems,
        {
          icon: <CreditCard size={18} />,
          label: 'Export Bancaire',
          href: '#banking',
        },
        {
          icon: <Zap size={18} />,
          label: 'Virements',
          href: '#transfers',
          badge: '1',
        },
        {
          icon: <FileText size={18} />,
          label: 'Rapports Finance',
          href: '#finance',
        },
      ];

    case UserRole.EMPLOYE:
      return [
        {
          icon: <FileText size={18} />,
          label: 'Mes Bulletins',
          href: '#my-bulletins',
        },
        {
          icon: <CreditCard size={18} />,
          label: 'Fiche Paie',
          href: '#payslip',
        },
      ];

    default:
      return baseItems;
  }
};

export const Sidebar: React.FC = () => {
  const { currentUser, currentRole } = useAuthStore();

  if (!currentRole) return null;

  const navItems = getRoleNavItems(currentRole);

  return (
    <aside className="flex flex-col bg-slate-900 text-white w-64 h-screen border-r border-slate-700">
      {/* Logo Header */}
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center justify-between gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-blue-500 rounded-lg flex items-center justify-center font-bold text-white text-lg">
            C
          </div>
          <div className="flex-1">
            <h1 className="text-sm font-bold text-white">CNXOne Paie</h1>
            <p className="text-xs text-slate-400">SEEG</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-2 overflow-y-auto">
        {navItems.map((item, idx) => (
          <NavItem
            key={idx}
            icon={item.icon}
            label={item.label}
            href={item.href}
            badge={item.badge}
          />
        ))}
      </nav>

      {/* User Profile Footer */}
      <div className="border-t border-slate-700 p-3">
        <div className="bg-slate-800 rounded-lg p-3 space-y-3">
          <div className="flex items-center gap-3">
            <Image
              src={
                currentUser?.avatar ||
                'https://api.dicebear.com/7.x/avataaars/svg?seed=User'
              }
              alt={currentUser?.name || 'Avatar'}
              width={40}
              height={40}
              className="w-10 h-10 rounded-full"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">
                {currentUser?.name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {currentUser?.role?.replace(/_/g, ' ')}
              </p>
            </div>
          </div>
          <button className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium text-xs transition-colors">
            <LogOut size={14} />
            Déconnexion
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;