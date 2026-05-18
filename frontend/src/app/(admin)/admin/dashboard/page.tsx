'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle,
  Clock,
  Users,
} from 'lucide-react';
import AdminSirhDashboard from '@/domains/shared/dashboard/components/AdminSirhDashboard';

export default function DashboardPage() {
  const router = useRouter();
  const { currentRole } = useAuthStore();

  useEffect(() => {
    if (currentRole === UserRole.DSI) {
      router.replace('/admin/paie/administration/integration');
    }
  }, [currentRole, router]);

  const activeProfile =
    currentRole === UserRole.GESTIONNAIRE_PAIE
      ? 'GESTIONNAIRE PAIE'
      : currentRole === UserRole.CHEF_SECTEUR
        ? 'CHEF SECTEUR'
        : 'ADMIN SIRH';

  // ────────────────────────────────────────────────────────────────────────
  // TABLEAU DE BORD - GESTIONNAIRE PAIE
  // ────────────────────────────────────────────────────────────────────────
  if (activeProfile === 'GESTIONNAIRE PAIE') {
    return (
      <div className="db-page">
        <h1
          style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: '0 0 1.5rem',
          }}
        >
          Tableau de bord
        </h1>

        {/* Banner Cycle */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1rem 1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ color: '#ef4444', fontWeight: '700' }}>
              CNXOne Paie
            </span>
            <span style={{ color: '#173F7A', fontWeight: '600' }}>
              SEEG - Cycle Novembre 2025
            </span>
          </div>
          <div
            style={{
              background: '#dcfce7',
              color: '#166534',
              padding: '0.4rem 1rem',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: '700',
            }}
          >
            OUVERT
          </div>
        </div>

        {/* KPI Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr 1fr',
            gap: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <div
                style={{
                  background: '#e0e7ff',
                  padding: '0.3rem',
                  borderRadius: '6px',
                  color: '#4f46e5',
                  display: 'flex',
                }}
              >
                <Users size={14} />
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  color: '#6b7a99',
                }}
              >
                Statut du cycle
              </span>
            </div>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: '700',
                color: '#1a2340',
                marginTop: '0.5rem',
              }}
            >
              Ouvert
            </div>
            <div
              style={{
                fontSize: '0.65rem',
                color: '#22c55e',
                fontWeight: '600',
              }}
            >
              +20%vs mois précédents
            </div>
          </div>
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <div
                style={{
                  background: '#e0e7ff',
                  padding: '0.3rem',
                  borderRadius: '6px',
                  color: '#4f46e5',
                  display: 'flex',
                }}
              >
                <Users size={14} />
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  color: '#6b7a99',
                }}
              >
                Employés actifs
              </span>
            </div>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: '700',
                color: '#1a2340',
                marginTop: '0.5rem',
              }}
            >
              4 487 / 4 500
            </div>
            <div
              style={{
                fontSize: '0.65rem',
                color: '#22c55e',
                fontWeight: '600',
              }}
            >
              (99,7%)
            </div>
          </div>
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <div
                style={{
                  background: '#e0e7ff',
                  padding: '0.3rem',
                  borderRadius: '6px',
                  color: '#4f46e5',
                  display: 'flex',
                }}
              >
                <Users size={14} />
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  color: '#6b7a99',
                }}
              >
                Acteurs notifiés
              </span>
            </div>
          </div>
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <div
                style={{
                  background: '#e0e7ff',
                  padding: '0.3rem',
                  borderRadius: '6px',
                  color: '#4f46e5',
                  display: 'flex',
                }}
              >
                <Users size={14} />
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  color: '#6b7a99',
                }}
              >
                Date limite saisie
              </span>
            </div>
          </div>
        </div>

        {/* Main section: Avancement + Activites */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          {/* Avancement par acteur */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.5rem',
            }}
          >
            <h2
              style={{
                fontSize: '1rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 1.5rem',
              }}
            >
              Avancement par acteur
            </h2>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
              }}
            >
              {[
                {
                  badge: 'DSI',
                  label: 'DSI - Fichiers.txt',
                  desc: 'En attente',
                  status: 'À faire',
                  color: '#22c55e',
                  bg: '#dcfce7',
                  progress: 0,
                },
                {
                  badge: 'CS',
                  label: 'Chef de Secteur - RIA / AE',
                  desc: '4 / 8 Secteurs',
                  status: 'À faire',
                  color: '#22c55e',
                  bg: '#dcfce7',
                  progress: 50,
                },
                {
                  badge: 'RH',
                  label: 'Correspondant RH - RIA / AE',
                  desc: '0 / 12 entités',
                  status: 'À faire',
                  color: '#3b82f6',
                  bg: '#dbeafe',
                  progress: 0,
                },
                {
                  badge: 'SI',
                  label: 'Admin SIRH - Intégration',
                  desc: 'En attente DSI',
                  status: 'Bloqué',
                  color: '#eab308',
                  bg: '#fef08a',
                  statusBg: '#fee2e2',
                  statusColor: '#ef4444',
                  progress: 0,
                },
              ].map((acteur, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    borderBottom: i === 3 ? 'none' : '1px solid #f1f5f9',
                    paddingBottom: i === 3 ? 0 : '1.5rem',
                  }}
                >
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: acteur.bg,
                      color: acteur.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '700',
                      fontSize: '0.85rem',
                    }}
                  >
                    {acteur.badge}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        color: '#1a2340',
                        marginBottom: '0.5rem',
                      }}
                    >
                      {acteur.label}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      <div
                        style={{
                          flex: 1,
                          height: '4px',
                          background: '#e2e8f0',
                          borderRadius: '2px',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${acteur.progress}%`,
                            background: acteur.color,
                          }}
                        ></div>
                      </div>
                      <span style={{ fontSize: '0.65rem', color: '#6b7a99' }}>
                        {acteur.desc}
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      background: acteur.statusBg || '#fef9c3',
                      color: acteur.statusColor || '#a16207',
                      padding: '0.3rem 0.8rem',
                      borderRadius: '20px',
                      fontSize: '0.7rem',
                      fontWeight: '700',
                      minWidth: '65px',
                      textAlign: 'center',
                    }}
                  >
                    {acteur.status}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Activités récentes */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <h2
              style={{
                fontSize: '1rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 0.25rem',
              }}
            >
              Activités récentes
            </h2>
            <p
              style={{
                fontSize: '0.65rem',
                color: '#6b7a99',
                margin: '0 0 1.5rem',
              }}
            >
              Dernières actions effectuées sur la plateforme.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              {[
                {
                  action: 'Activation de 12 nouveaux employés',
                  time: "Il y'a 2 heures",
                  isBlue: true,
                },
                {
                  action: 'Import du fichier SINGA Novembre 2025',
                  time: "Il y'a 5 heures",
                  isBlue: true,
                },
                {
                  action: 'Modification de la convention collective',
                  time: 'Hier 11:15',
                },
                {
                  action: '3 fichiers Assur Auto en erreur d&apos;import',
                  time: 'Hier 11:15',
                  isBlue: true,
                },
                {
                  action: 'Validation de 45 demandes de congé',
                  time: 'Hier 11:15',
                },
                {
                  action: 'Import du fichier SINGA Novembre 2025',
                  time: "Il y'a 5 heures",
                  isBlue: true,
                },
                {
                  action: 'Mise à jour légale',
                  time: 'Hier 11:15',
                  isBlue: true,
                },
                {
                  action: 'Validation de 45 demandes de congé',
                  time: 'Hier 11:15',
                },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem 0',
                    borderBottom: i === 7 ? 'none' : '1px solid #f1f5f9',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: item.isBlue ? '#173F7A' : '#374660',
                      fontWeight: '500',
                    }}
                  >
                    {item.action}
                  </span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      color: item.isBlue ? '#173F7A' : '#6b7a99',
                      fontWeight: '600',
                    }}
                  >
                    {item.time}
                  </span>
                </div>
              ))}
            </div>

            <button
              style={{
                width: '100%',
                padding: '0.75rem',
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '6px',
                color: '#374660',
                fontWeight: '600',
                fontSize: '0.75rem',
                cursor: 'pointer',
                marginTop: '1rem',
              }}
            >
              Voir toutes les activités
            </button>
          </div>
        </div>

        {/* Jalons du cycle */}
        <div
          style={{
            background: '#fff',
            border: '1px solid #e8edf5',
            borderRadius: '10px',
            padding: '1.5rem',
          }}
        >
          <h2
            style={{
              fontSize: '1rem',
              fontWeight: '700',
              color: '#1a2340',
              margin: '0 0 2rem',
            }}
          >
            Jalons du cycle - Avril 2026
          </h2>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              position: 'relative',
              padding: '0 2rem',
            }}
          >
            {/* Connecting lines */}
            <div
              style={{
                position: 'absolute',
                top: '20px',
                left: '6rem',
                right: '6rem',
                height: '2px',
                zIndex: 0,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{ height: '100%', width: '20%', background: '#22c55e' }}
              ></div>
              <div
                style={{ height: '100%', width: '20%', background: '#64748b' }}
              ></div>
              <div
                style={{ height: '100%', width: '20%', background: '#64748b' }}
              ></div>
              <div
                style={{ height: '100%', width: '20%', background: '#64748b' }}
              ></div>
            </div>

            {[
              {
                label: 'Ouverture',
                date: '18 Mars',
                status: 'done',
                color: '#22c55e',
              },
              {
                label: 'Collecte',
                date: '≤ 15 Avril',
                status: 'active',
                color: '#f97316',
              },
              {
                label: 'Calcul',
                date: '16-20 Avril',
                status: 'pending',
                color: '#64748b',
              },
              {
                label: 'Signature',
                date: '21-24 Avril',
                status: 'pending',
                color: '#64748b',
              },
              {
                label: 'Clôture',
                date: '25-30 Avril',
                status: 'pending',
                color: '#64748b',
              },
            ].map((jalon, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.75rem',
                  zIndex: 1,
                  background: '#fff',
                  padding: '0 1rem',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background:
                      jalon.status === 'done'
                        ? jalon.color
                        : jalon.status === 'active'
                          ? '#fff'
                          : '#e2e8f0',
                    border:
                      jalon.status === 'active'
                        ? `2px solid ${jalon.color}`
                        : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                  }}
                >
                  {jalon.status === 'done' ? (
                    <CheckCircle size={20} />
                  ) : jalon.status === 'active' ? (
                    <div
                      style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        background: jalon.color,
                      }}
                    ></div>
                  ) : (
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: '#94a3b8',
                      }}
                    ></div>
                  )}
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: jalon.color,
                    }}
                  >
                    {jalon.label}
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: '#6b7a99',
                      marginTop: '0.25rem',
                    }}
                  >
                    {jalon.date}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ────────────────────────────────────────────────────────────────────────
  // TABLEAU DE BORD - CHEF DE SECTEUR
  // ────────────────────────────────────────────────────────────────────────
  if (activeProfile === 'CHEF SECTEUR') {
    return (
      <div className="db-page">
        <h1
          style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            color: '#1a2340',
            margin: '0 0 1.5rem',
          }}
        >
          Tableau de bord
        </h1>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          {/* KPI Cards 2x2 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
            }}
          >
            {/* Card 1 — Employés dans mon secteur */}
            <div
              style={{
                background: '#fff',
                border: '1px solid #e8edf5',
                borderRadius: '10px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div
                  style={{
                    background: '#e0e7ff',
                    padding: '0.4rem',
                    borderRadius: '6px',
                    color: '#4f46e5',
                    display: 'flex',
                  }}
                >
                  <Users size={16} />
                </div>
                <span
                  style={{ fontSize: '0.85rem', fontWeight: '600', color: '#6b7a99' }}
                >
                  Employés dans mon secteur
                </span>
              </div>
              <div
                style={{
                  fontSize: '1.1rem',
                  fontWeight: '700',
                  color: '#1a2340',
                  marginTop: '0.5rem',
                }}
              >
                142
              </div>
              <div style={{ fontSize: '0.7rem', color: '#6b7a99', fontWeight: '500' }}>
                Secteur Libreville Nord
              </div>
            </div>

            {/* Card 2 — Heures sup. déclarées */}
            <div
              style={{
                background: '#fff',
                border: '1px solid #e8edf5',
                borderRadius: '10px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div
                  style={{
                    background: '#e0e7ff',
                    padding: '0.4rem',
                    borderRadius: '6px',
                    color: '#4f46e5',
                    display: 'flex',
                  }}
                >
                  <Clock size={16} />
                </div>
                <span
                  style={{ fontSize: '0.85rem', fontWeight: '600', color: '#6b7a99' }}
                >
                  Heures sup. déclarées
                </span>
              </div>
              <div
                style={{
                  fontSize: '1.1rem',
                  fontWeight: '700',
                  color: '#1a2340',
                  marginTop: '0.5rem',
                }}
              >
                1 248 h
              </div>
              <div
                style={{ fontSize: '0.7rem', color: '#22c55e', fontWeight: '600' }}
              >
                +12% vs mois précédent
              </div>
            </div>

            {/* Card 3 — Demandes de congé en attente */}
            <div
              style={{
                background: '#fff',
                border: '1px solid #e8edf5',
                borderRadius: '10px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div
                  style={{
                    background: '#fff7ed',
                    padding: '0.4rem',
                    borderRadius: '6px',
                    color: '#ea580c',
                    display: 'flex',
                  }}
                >
                  <CalendarDays size={16} />
                </div>
                <span
                  style={{ fontSize: '0.85rem', fontWeight: '600', color: '#6b7a99' }}
                >
                  Demandes de congé en attente
                </span>
              </div>
            </div>

            {/* Card 4 — Absences à régulariser */}
            <div
              style={{
                background: '#fff',
                border: '1px solid #e8edf5',
                borderRadius: '10px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div
                  style={{
                    background: '#fee2e2',
                    padding: '0.4rem',
                    borderRadius: '6px',
                    color: '#ef4444',
                    display: 'flex',
                  }}
                >
                  <AlertTriangle size={16} />
                </div>
                <span
                  style={{ fontSize: '0.85rem', fontWeight: '600', color: '#6b7a99' }}
                >
                  Absences à régulariser
                </span>
              </div>
            </div>
          </div>

          {/* Alertes & Conformités */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <h2
              style={{
                fontSize: '1.1rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 0.25rem',
              }}
            >
              Alertes & Conformités
            </h2>
            <p
              style={{ fontSize: '0.65rem', color: '#6b7a99', margin: '0 0 1.5rem' }}
            >
              Dernières actions effectuées sur la plateforme.
            </p>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                justifyContent: 'space-between',
              }}
            >
              {[
                '3 demandes de congé non traitées',
                '5 employés avec heures sup. en attente de validation',
                'Absences injustifiées à régulariser (3)',
                'Revue de performance Q2 2026 en attente',
                "2 employés en fin de période d'essai",
              ].map((alerte, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.6rem 0',
                    borderBottom: i === 4 ? 'none' : '1px solid #f1f5f9',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.8rem',
                      color: '#374660',
                      fontWeight: '500',
                    }}
                  >
                    {alerte}
                  </span>
                  <button
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#3b82f6',
                      fontWeight: '600',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}
                  >
                    Traiter
                  </button>
                </div>
              ))}
            </div>

            <button
              style={{
                width: '100%',
                padding: '0.75rem',
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '6px',
                color: '#374660',
                fontWeight: '600',
                fontSize: '0.75rem',
                cursor: 'pointer',
                marginTop: '1.5rem',
              }}
            >
              Voir toutes les alertes & Conformités
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1.5rem',
          }}
        >
          {/* Accès rapide */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <h2
              style={{
                fontSize: '1.1rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 1.5rem',
              }}
            >
              Accès rapide
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {[
                'Déclarer des heures supplémentaires',
                'Gérer les demandes de congé',
                'Consulter les présences du secteur',
                'Liste des employés du secteur',
              ].map((link, i) => (
                <div
                  key={i}
                  style={{
                    padding: '1rem 0',
                    borderBottom: i === 3 ? 'none' : '1px solid #f1f5f9',
                    fontSize: '0.85rem',
                    color: '#1a2340',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  {link}
                </div>
              ))}
            </div>
          </div>

          {/* Journal d'activité */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e8edf5',
              borderRadius: '10px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <h2
              style={{
                fontSize: '1.1rem',
                fontWeight: '700',
                color: '#1a2340',
                margin: '0 0 0.25rem',
              }}
            >
              Journal d&apos;activité
            </h2>
            <p
              style={{ fontSize: '0.65rem', color: '#6b7a99', margin: '0 0 1.5rem' }}
            >
              Dernières actions effectuées sur la plateforme.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              {[
                {
                  action: 'Déclaration heures sup. Novembre 2025 soumise',
                  time: "Il y'a 2 heures",
                  isBlue: true,
                },
                {
                  action: 'Validation de 3 demandes de congé',
                  time: "Il y'a 5 heures",
                  isBlue: true,
                },
                {
                  action: 'Absence de M. Ndong régularisée',
                  time: 'Hier 11:15',
                },
                {
                  action: 'Refus congé Mme Obiang - effectif insuffisant',
                  time: 'Hier 11:15',
                  isBlue: true,
                },
                {
                  action: 'Déclaration heures sup. Octobre 2025 validée',
                  time: 'Hier 09:00',
                },
                {
                  action: '2 nouvelles demandes de congé reçues',
                  time: '12/05 08:30',
                  isBlue: true,
                },
                {
                  action: 'Mise à jour fiche employé M. Moussavou',
                  time: '11/05 14:00',
                  isBlue: true,
                },
                {
                  action: 'Rapport mensuel de présences généré',
                  time: '11/05 09:45',
                },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.6rem 0',
                    borderBottom: i === 7 ? 'none' : '1px solid #f1f5f9',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.8rem',
                      color: item.isBlue ? '#1e3a8a' : '#374660',
                      fontWeight: '500',
                    }}
                  >
                    {item.action}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: item.isBlue ? '#1e3a8a' : '#6b7a99',
                      fontWeight: '600',
                    }}
                  >
                    {item.time}
                  </span>
                </div>
              ))}
            </div>

            <button
              style={{
                width: '100%',
                padding: '0.75rem',
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '6px',
                color: '#374660',
                fontWeight: '600',
                fontSize: '0.75rem',
                cursor: 'pointer',
                marginTop: '1rem',
              }}
            >
              Voir toutes les activités
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ────────────────────────────────────────────────────────────────────────
  // ─────────────────────────────────────────────────────────────────────
  // TABLEAU DE BORD - ADMIN SIRH
  // ─────────────────────────────────────────────────────────────────────
  return <AdminSirhDashboard />;
}
