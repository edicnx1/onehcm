'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart2,
  ClipboardList,
  Clock,
  FileSearch,
  FileText,
  Landmark,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react';

import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import { useUiStore, type ActiveSpace } from '@/domains/shared/uiStore';
import NavItem, { NavItemDef } from './NavItem';

/* ─── Types ──────────────────────────────────────────────────────── */

interface NavSection {
  heading?: string;
  items: NavItemDef[];
}

/* ─── Rôles avec accès espace admin ─────────────────────────────── */

const ADMIN_ROLES = new Set<string>([
  UserRole.ADMIN_SIRH,
  UserRole.CHEF_SECTEUR,
  UserRole.CORRESPONDANT_RH,
  UserRole.GESTIONNAIRE_PAIE,
  UserRole.CHEF_SERVICE_PAIE,
  UserRole.DFC,
  UserRole.DSI,
]);

/* ─── Navigation Espace Employé (identique pour tous les rôles) ──── */

const EMPLOYEE_SECTIONS: NavSection[] = [
  {
    heading: 'Espace Employé',
    items: [
      {
        label: 'Tableau de bord',
        href: '/employee/dashboard',
        icon: <LayoutDashboard size={14} />,
      },
      {
        label: 'Mon parcours',
        icon: <BarChart2 size={14} />,
        children: [
          { label: '1. Identification & acquisition des talents', isDisabled: true },
          { label: '2. Intégration & socialisation', isDisabled: true },
          {
            label: '3. Engagement & performance',
            children: [
              { label: 'Présences & Temps', href: '/employee/my-attendance' },
              { label: 'Gestion des congés', href: '/employee/my-leave' },
              { label: 'Bulletins de paie', href: '/employee/my-bulletins' },
            ],
          },
          { label: '4. Développement des employés', isDisabled: true },
          { label: '5. Transition & départ', isDisabled: true },
        ],
      },
      {
        label: 'Mes demandes',
        href: '/employee/my-requests',
        icon: <ClipboardList size={14} />,
      },
      {
        label: 'Mon profil',
        href: '/employee/profile',
        icon: <Users size={14} />,
      },
    ],
  },
];

/* ─── Navigation Espace Admin par rôle ──────────────────────────── */

const ADMIN_SECTIONS: Partial<Record<UserRole, NavSection[]>> = {
  [UserRole.ADMIN_SIRH]: [
    {
      heading: 'Administration SIRH',
      items: [
        {
          label: 'Tableau de bord',
          href: '/admin/dashboard',
          icon: <LayoutDashboard size={14} />,
        },
        {
          label: 'Configuration',
          icon: <Settings size={14} />,
          children: [
            {
              label: '1. CNXOne Paie',
              children: [
                {
                  label: 'Rubrique de paie',
                  href: '/admin/paie/administration/configuration/rubriques',
                },
                {
                  label: 'Référentiels légaux et réglementaires',
                  href: '/admin/paie/administration/configuration/referentiels',
                },
              ],
            },
            { label: '2. CNXOne HCM', isDisabled: true },
            {
              label: '3. Paramètres',
              children: [
                {
                  label: 'Profil entreprise',
                  href: '/admin/paie/administration/configuration/entreprises',
                },
                {
                  label: 'Intégration des employés',
                  href: '/admin/dch/employes/integration',
                },
              ],
            },
          ],
        },
        {
          label: 'Veille légale et réglementaire',
          href: '/admin/paie/administration/veille',
          icon: <FileSearch size={14} />,
        },
        {
          label: 'Intégration des données',
          href: '/admin/paie/administration/integration',
          icon: <RefreshCw size={14} />,
        },
        {
          label: "Journal d'activité",
          href: '/admin/journal-activite',
          icon: <ClipboardList size={14} />,
        },
      ],
    },
  ],

  [UserRole.GESTIONNAIRE_PAIE]: [
    {
      heading: 'Gestion Paie',
      items: [
        {
          label: 'Tableau de bord',
          href: '/admin/dashboard',
          icon: <LayoutDashboard size={14} />,
        },
        {
          label: 'Calcul',
          href: '/admin/paie/cycles/calcul',
          icon: <Settings size={14} />,
        },
        {
          label: 'Vérification des données',
          href: '/admin/paie/workflow/verification',
          icon: <FileText size={14} />,
        },
        {
          label: 'Vérification des pré-bulletins',
          href: '/admin/paie/bulletins/pre-bulletins',
          icon: <FileText size={14} />,
        },
      ],
    },
  ],

  [UserRole.CHEF_SECTEUR]: [
    {
      heading: 'Chef de Secteur',
      items: [
        {
          label: 'Tableau de bord',
          href: '/admin/dashboard',
          icon: <LayoutDashboard size={14} />,
        },
        {
          label: 'Déclaration des heures supplémentaires',
          href: '/admin/dch/overtime',
          icon: <Clock size={14} />,
        },
        {
          label: 'Gestion de demande des congés',
          href: '/admin/dch/conges',
          icon: <ClipboardList size={14} />,
        },
      ],
    },
  ],

  [UserRole.CORRESPONDANT_RH]: [
    {
      heading: 'Correspondant RH',
      items: [
        {
          label: 'Tableau de bord',
          href: '/admin/dashboard',
          icon: <LayoutDashboard size={14} />,
        },
        {
          label: 'Approbation des données',
          href: '/admin/dch/approbation',
          icon: <ClipboardList size={14} />,
        },
        {
          label: 'Gestion des employés',
          href: '/admin/dch/rh-employes',
          icon: <Users size={14} />,
        },
      ],
    },
  ],

  [UserRole.CHEF_SERVICE_PAIE]: [
    {
      heading: 'Chef Service Paie',
      items: [
        {
          label: 'Tableau de bord',
          href: '/admin/dashboard',
          icon: <LayoutDashboard size={14} />,
        },
        { label: 'Interface en construction', icon: <Settings size={14} />, isDisabled: true },
      ],
    },
  ],

  [UserRole.DFC]: [
    {
      heading: 'DFC',
      items: [
        {
          label: 'Tableau de bord',
          href: '/admin/dashboard',
          icon: <LayoutDashboard size={14} />,
        },
        {
          label: 'Fichiers de virement bancaire',
          href: '/admin/paie/virements',
          icon: <Landmark size={14} />,
        },
      ],
    },
  ],
  [UserRole.DSI]: [
    {
      heading: 'DSI',
      items: [
        {
          label: 'Intégration des données',
          href: '/admin/paie/administration/integration',
          icon: <RefreshCw size={14} />,
        },
      ],
    },
  ],
};

function buildGenericAdminNav(roleLabel: string): NavSection[] {
  return [
    {
      heading: roleLabel,
      items: [
        {
          label: 'Tableau de bord',
          href: '/admin/dashboard',
          icon: <LayoutDashboard size={14} />,
        },
        { label: 'Interface en construction', icon: <Settings size={14} />, isDisabled: true },
      ],
    },
  ];
}

/* ─── Composant principal ────────────────────────────────────────── */

export default function DashboardSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const { isSidebarOpen, activeSpace, setActiveSpace } = useUiStore();

  const role = (user?.role ?? '') as UserRole;
  const hasAdminAccess = ADMIN_ROLES.has(role);

  /* Synchronise l'espace actif avec l'URL courante */
  useEffect(() => {
    if (pathname.startsWith('/admin')) setActiveSpace('admin');
    else if (pathname.startsWith('/employee')) setActiveSpace('employee');
  }, [pathname, setActiveSpace]);

  /* Les rôles employé-seul sont toujours en espace employé */
  const currentSpace: ActiveSpace = hasAdminAccess ? activeSpace : 'employee';

  const sections: NavSection[] =
    currentSpace === 'employee'
      ? EMPLOYEE_SECTIONS
      : (ADMIN_SECTIONS[role] ?? buildGenericAdminNav(role));

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <>
      {/* Overlay mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-50 lg:hidden"
          onClick={() => useUiStore.getState().setSidebarOpen(false)}
        />
      )}

      <aside className={`db-sidebar ${isSidebarOpen ? '' : 'db-sidebar--closed'}`}>

        {/* Logo */}
        <div className="db-sidebar-logo">
          <Image
            src="/assets/images/logo/logo-seeg.png"
            alt="Logo SEEG"
            width={56}
            height={56}
            priority
            style={{ objectFit: 'contain' }}
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://ui-avatars.com/api/?name=SEEG&background=1a3a6b&color=fff';
            }}
          />
        </div>

        {/* Navigation */}
        <nav className="db-nav db-nav--scroll">
          {sections.map((section, si) => (
            <div key={si} className="db-nav-section">
              {section.heading && (
                <p className="db-nav-section-heading">{section.heading}</p>
              )}
              {section.items.map((item, ii) => (
                <NavItem key={ii} item={item} />
              ))}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="db-sidebar-footer">
          {user && (
            <p className="db-sidebar-user" title={user.email}>
              {user.name}
            </p>
          )}
          <button className="db-logout-btn" onClick={handleLogout}>
            <LogOut size={14} />
            <span>Se déconnecter</span>
          </button>
        </div>

      </aside>
    </>
  );
}
