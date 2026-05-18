'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  CheckCheck,
  ChevronRight,
  Eye,
  LogOut,
  PanelLeft,
} from 'lucide-react';

import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import { useUiStore } from '@/domains/shared/uiStore';
import { useNotifications, fmtRelativeTime } from '@/domains/shared/notifications/hooks/useNotifications';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/* ── Toggle Switch ───────────────────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onChange(); }}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
        checked ? 'bg-[#1a3a6b]' : 'bg-slate-200'
      }`}
    >
      <span className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200 ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
    </button>
  );
}

/* ── Type icon selon NotificationType (0=Info,1=Warning,2=Error,3=Success) */
function notifDotColor(type?: number): string {
  switch (type) {
    case 1: return 'bg-amber-400';
    case 2: return 'bg-red-500';
    case 3: return 'bg-emerald-500';
    default: return 'bg-blue-500';
  }
}

/* ── Rôles avec accès espace admin ────────────────────────────────
   Tous les rôles SAUF EMPLOYE peuvent switcher entre les deux espaces */
const ADMIN_ROLES = new Set<string>([
  UserRole.ADMIN_SIRH,
  UserRole.CHEF_SECTEUR,
  UserRole.CORRESPONDANT_RH,
  UserRole.GESTIONNAIRE_PAIE,
  UserRole.CHEF_SERVICE_PAIE,
  UserRole.DFC,
  UserRole.DSI,
]);

/* ── Labels rôles ────────────────────────────────────────────────── */
const ROLE_LABELS: Record<string, string> = {
  ADMIN_SIRH:        'Admin SIRH',
  GESTIONNAIRE_PAIE: 'Gestionnaire Paie',
  CHEF_SECTEUR:      'Chef de Secteur',
  CORR_RH:           'Correspondant RH',
  CHEF_SERVICE_PAIE: 'Chef Service Paie',
  DFC:               'DFC',
  DSI:               'DSI',
  EMPLOYE:           'Employé',
};

/* ── Composant principal ─────────────────────────────────────────── */
export default function DashboardHeader() {
  const { toggleSidebar, isSidebarOpen, activeSpace, setActiveSpace } = useUiStore();
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

  const [notifEnabled, setNotifEnabled] = useState(true);
  const [notifTab, setNotifTab] = useState<'all' | 'unread'>('all');

  /* Sélecteur Zustand direct — réactif ET synchrone dès la réhydratation */
  const hasAdminAccess = useAuthStore(
    useCallback((state) => ADMIN_ROLES.has(state.user?.role ?? ''), [])
  );

  const avatarUrl =
    user?.avatar ??
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'U')}&background=1a3a6b&color=fff&size=80`;

  const visibleNotifs = notifEnabled
    ? (notifTab === 'all' ? notifications : notifications.filter((n) => !n.isRead))
    : [];

  const handleLogout = () => { logout(); router.push('/login'); };

  const handleSwitchSpace = () => {
    const target = activeSpace === 'admin' ? 'employee' : 'admin';
    setActiveSpace(target);
    router.push(target === 'admin' ? '/admin/dashboard' : '/employee/dashboard');
  };

  const handleNotifClick = (id?: number, linkUrl?: string | null) => {
    if (id) void markRead(id);
    if (linkUrl) router.push(linkUrl);
  };

  const roleLabel = ROLE_LABELS[user?.role ?? ''] ?? (user?.role ?? '');

  return (
    <header className="db-topbar hidden md:flex">
      {/* ── Toggle sidebar ── */}
      <div className="db-topbar-left">
        <button onClick={toggleSidebar} className="db-menu-icon-wrap" aria-label="Basculer le menu">
          <PanelLeft size={20} className={`transition-colors ${isSidebarOpen ? 'text-slate-700' : 'text-slate-400'}`} />
        </button>
      </div>

      <div className="db-topbar-right">

        {/* ── Dropdown Profil ── */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="db-header-profile outline-none focus:outline-none" aria-label="Profil">
              <div className="db-header-avatar-wrap">
                <Image
                  src={avatarUrl} alt={user?.name ?? 'Profil'} width={32} height={32}
                  className="db-header-avatar"
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'U')}&background=1a3a6b&color=fff&size=80`; }}
                />
                <span className="db-avatar-status" />
              </div>
              <ChevronRight size={13} className="db-header-chevron" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={10} className="w-[268px] p-0 rounded-2xl shadow-xl border border-slate-100 bg-white overflow-hidden">
            {/* Header profil */}
            <div className="flex items-center gap-3 px-4 py-4">
              <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 border border-slate-100 shadow-sm">
                <Image src={avatarUrl} alt={user?.name ?? 'Profil'} width={44} height={44} className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'U')}&background=1a3a6b&color=fff&size=80`; }} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[13px] font-bold text-slate-900 truncate uppercase tracking-wide">{user?.name ?? 'Utilisateur'}</span>
                <span className="text-[11px] text-slate-400 truncate leading-tight">{user?.email ?? ''}</span>
                <span className="text-[11px] text-slate-500 leading-tight mt-0.5">
                  {roleLabel}&nbsp;–&nbsp;<span className="text-[#1a3a6b] font-semibold">SEEG</span>
                </span>
              </div>
            </div>

            <div className="h-px bg-slate-100" />

            {/* Toggle notifications */}
            <div className="flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <Bell size={15} className="text-slate-400" />
                <span className="text-[13px] text-slate-700">Notifications</span>
              </div>
              <Toggle checked={notifEnabled} onChange={() => setNotifEnabled((v) => !v)} />
            </div>

            {/* Voir profil */}
            <button
              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[13px] text-slate-700 hover:bg-slate-50 transition-colors"
              onClick={() => router.push('/employee/profile')}
            >
              <Eye size={15} className="text-slate-400" />
              <span>Voir mon profil</span>
            </button>

            {/* Déconnexion */}
            <button onClick={handleLogout} className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[13px] text-red-500 hover:bg-red-50 transition-colors">
              <LogOut size={15} className="text-red-400" />
              <span>Se déconnecter</span>
            </button>

            {/* Switch espace — tous sauf EMPLOYE */}
            {hasAdminAccess && (
              <>
                <div className="h-px bg-slate-100" />
                <button
                  onClick={handleSwitchSpace}
                  className="flex items-center justify-between w-full px-4 py-2.5 text-[13px] text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <span>{activeSpace === 'admin' ? 'Espace employé' : 'Espace admin'}</span>
                  <ArrowLeftRight size={14} className="text-slate-400" />
                </button>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* ── Cloche Notifications ── */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="db-header-bell outline-none focus:outline-none" aria-label="Notifications">
              <div className="db-bell-wrap">
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="db-bell-badge">
                    {unreadCount > 9 ? '9+' : undefined}
                  </span>
                )}
              </div>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={10} className="w-[360px] p-0 rounded-2xl shadow-xl border border-slate-100 bg-white overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-4 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-bold text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <span className="bg-[#1a3a6b] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                    {unreadCount}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={() => void markAllRead()}
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#1a3a6b] transition-colors"
                >
                  <CheckCheck size={13} />
                  Tout lire
                </button>
              )}
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-100 px-4">
              {([{ key: 'all', label: 'Tout' }, { key: 'unread', label: `Non lu${unreadCount > 0 ? ` (${unreadCount})` : ''}` }] as const).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={(e) => { e.preventDefault(); setNotifTab(key); }}
                  className={`pb-2 mr-6 text-[13px] font-medium transition-colors ${notifTab === key ? 'text-slate-900 border-b-2 border-slate-900 -mb-px' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Liste */}
            <div className="max-h-[380px] overflow-y-auto">
              {!notifEnabled ? (
                <p className="text-center text-[13px] text-slate-400 py-8">Notifications désactivées</p>
              ) : visibleNotifs.length === 0 ? (
                <p className="text-center text-[13px] text-slate-400 py-8">Aucune notification</p>
              ) : (
                visibleNotifs.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotifClick(notif.id, notif.linkUrl)}
                    className={`flex items-start gap-3 px-4 py-3 transition-colors cursor-pointer border-b border-slate-50 last:border-0 ${notif.isRead ? 'hover:bg-slate-50' : 'bg-blue-50/40 hover:bg-blue-50'}`}
                  >
                    {/* Icône SEEG */}
                    <div className="w-9 h-9 rounded-full bg-[#1a3a6b] flex items-center justify-center flex-shrink-0 mt-0.5 overflow-hidden">
                      <Image
                        src="/assets/images/logo/logo-seeg.png" alt="SEEG" width={36} height={36}
                        className="w-6 h-6 object-contain brightness-0 invert"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    </div>

                    {/* Contenu */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-[13px] leading-tight ${notif.isRead ? 'text-slate-700 font-medium' : 'text-slate-900 font-semibold'}`}>
                        {notif.title ?? 'Notification'}
                      </p>
                      {notif.message && (
                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                          {notif.message}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400 mt-1">
                        {fmtRelativeTime(notif.createdAt)}
                      </p>
                    </div>

                    {/* Indicateur non lu */}
                    {!notif.isRead && (
                      <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${notifDotColor(notif.type)}`} />
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <div className="px-4 py-3 border-t border-slate-100">
                <button
                  onClick={() => router.push('/employee/notifications')}
                  className="w-full py-2.5 rounded-xl bg-slate-100 text-[13px] text-slate-600 font-medium hover:bg-slate-200 transition-colors"
                >
                  Voir toutes les notifications
                </button>
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

      </div>
    </header>
  );
}
