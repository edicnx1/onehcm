'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import {
  Users, UserCheck, FolderSync, AlertTriangle, Bell,
  ChevronRight, FileSearch, RefreshCw, Settings,
  Clock, Loader2, CheckCircle2, Building2, BookOpen,
  TrendingUp, ShieldAlert,
} from 'lucide-react';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import type { AuditLog } from '@/domains/shared/api/generated/dsi/model/auditLog';
import type { ExternalFile } from '@/domains/paie/administration/types/integration.types';

/* ─── Types ──────────────────────────────────────────────────────── */
interface AdminKpis {
  employeesTotal: number;
  employeesToActivate: number;
  filesToIntegrate: number;
  externalFilesPending: number;
}

interface AdminAlert {
  id: string;
  title: string;
  severity: string;
  message: string;
  createdAt: string;
}

interface FilesStats {
  pending: number;
  transferred: number;
  error: number;
  total: number;
}

interface EmployeesPage {
  pageNumber: number;
  pageSize: number;
  total: number;
  items: { id: number; status?: string; statut?: string; role?: string }[];
}

/* ─── Helpers ────────────────────────────────────────────────────── */
function severityStyle(s: string) {
  switch (s?.toLowerCase()) {
    case 'critical': return { dot: '#dc2626', badge: '#fee2e2', text: '#991b1b', bar: '#dc2626' };
    case 'warning':  return { dot: '#d97706', badge: '#fef3c7', text: '#92400e', bar: '#f59e0b' };
    case 'info':     return { dot: '#2563eb', badge: '#dbeafe', text: '#1d4ed8', bar: '#3b82f6' };
    default:         return { dot: '#64748b', badge: '#f1f5f9', text: '#475569', bar: '#94a3b8' };
  }
}

function fmtRelative(ts?: string | null): string {
  if (!ts) return '';
  try {
    const m = Math.floor((Date.now() - new Date(ts).getTime()) / 60_000);
    if (m < 1) return 'À l\'instant';
    if (m < 60) return `${m}min`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    return `${Math.floor(h / 24)}j`;
  } catch { return ''; }
}

const ACTION_LABELS: Record<string, string> = {
  POST: 'Créé', PUT: 'Modifié', PATCH: 'Modifié', DELETE: 'Supprimé', Login: 'Connexion',
};
const ENTITY_FR: Record<string, string> = {
  employees: 'Employé', 'external-files': 'Fichier ext.', auth: 'Auth.',
  'payroll-config': 'Config. Paie', 'regulatory-watch': 'Veille légale',
  rubriques: 'Rubrique', referentiels: 'Référentiel', entreprises: 'Entreprise',
};
const MODULE_MAP: Record<string, string> = {
  employees: 'Employés', 'external-files': 'Intégration', auth: 'Sécurité',
  'payroll-config': 'Paramétrage paie', 'regulatory-watch': 'Veille légale',
  leaves: 'Congés', 'payroll-run': 'Paie',
};
const ACTION_BADGE: Record<string, { bg: string; text: string }> = {
  POST:   { bg: '#dcfce7', text: '#166534' }, PUT:    { bg: '#dbeafe', text: '#1d4ed8' },
  PATCH:  { bg: '#dbeafe', text: '#1d4ed8' }, DELETE: { bg: '#fee2e2', text: '#991b1b' },
};

function fmtAuditLine(log: AuditLog): string {
  const a = ACTION_LABELS[log.action ?? ''] ?? log.action ?? '?';
  const e = ENTITY_FR[(log.entityName ?? '').toLowerCase()] ?? log.entityName ?? 'Ressource';
  return `${a} — ${e}`;
}

/* ─── Hook de données ────────────────────────────────────────────── */
function useAdminSirhDashboard() {
  const router  = useRouter();
  const { logout } = useAuthStore();

  const [kpis,           setKpis]           = useState<AdminKpis | null>(null);
  const [employeesTotal, setEmployeesTotal] = useState<number | null>(null);
  const [pendingCount,   setPendingCount]   = useState<number | null>(null);
  const [alerts,         setAlerts]         = useState<AdminAlert[]>([]);
  const [auditLogs,      setAuditLogs]      = useState<AuditLog[]>([]);
  const [filesStats,     setFilesStats]     = useState<FilesStats | null>(null);
  const [loading,        setLoading]        = useState(true);

  const handle401 = useCallback((err: unknown): boolean => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      logout(); router.push('/login'); return true;
    }
    return false;
  }, [logout, router]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [kpisRes, alertsRes, empTotalRes] = await Promise.allSettled([
        axiosInstance.get<AdminKpis>('/v1/dashboard/admin/kpis'),
        axiosInstance.get<AdminAlert[]>('/v1/dashboard/admin/alerts'),
        axiosInstance.get<EmployeesPage>('/v1/employees', { params: { pageSize: 1, pageNumber: 1 } }),
      ]);
      if (kpisRes.status     === 'fulfilled') setKpis(kpisRes.value.data);
      if (alertsRes.status   === 'fulfilled') setAlerts(Array.isArray(alertsRes.value.data) ? alertsRes.value.data : []);
      if (empTotalRes.status === 'fulfilled') setEmployeesTotal(empTotalRes.value.data?.total ?? null);

      /* Employés en attente — GET /v1/sirh/employees/pending */
      try {
        const res = await axiosInstance.get('/v1/sirh/employees/pending');
        const raw = res.data;
        const list: unknown[] = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.items) ? raw.items : [];
        setPendingCount(list.length);
      } catch { /* silencieux */ }

      /* Fichiers externes — GET /v1/dsi/external-files */
      try {
        const res = await axiosInstance.get('/v1/dsi/external-files');
        const raw = res.data;
        const list: ExternalFile[] = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.items) ? raw.items : [];
        const stats: FilesStats = { pending: 0, transferred: 0, error: 0, total: list.length };
        list.forEach((f) => {
          const s = (f.status ?? '').toLowerCase();
          if (s === 'transferred' || s === 'integrated' || s === 'transmis') stats.transferred++;
          else if (s === 'error') stats.error++;
          else stats.pending++;
        });
        setFilesStats(stats);
      } catch { /* silencieux */ }

      /* Audit logs — GET /v1/audit */
      try {
        const res = await axiosInstance.get('/v1/audit', { params: { pageSize: 50, page: 1 } });
        const raw = res.data;
        const list: AuditLog[] = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : Array.isArray(raw?.data) ? raw.data : [];
        setAuditLogs(list.filter((l) => l.userId !== 'string' && l.action !== 'string' && !!l.timestamp));
      } catch { /* accès non autorisé — silencieux */ }

    } catch (err) {
      handle401(err);
    } finally {
      setLoading(false);
    }
  }, [handle401]);

  useEffect(() => { void fetchAll(); }, [fetchAll]);

  /* Graphique activité 7 jours */
  const activityChart = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const count = auditLogs.filter((l) => {
      if (!l.timestamp) return false;
      const ld = new Date(l.timestamp);
      return ld.getDate() === d.getDate() && ld.getMonth() === d.getMonth();
    }).length;
    return { day: d.toLocaleDateString('fr-FR', { weekday: 'short' }), actions: count };
  });

  /* Calculs dérivés */
  const totalReal   = employeesTotal ?? kpis?.employeesTotal ?? 0;
  const activeCount = kpis?.employeesTotal ?? 0;
  const toActivate  = pendingCount ?? kpis?.employeesToActivate ?? 0;
  const otherCount  = Math.max(totalReal - activeCount - toActivate, 0);

  const pieData = totalReal > 0 ? [
    { name: 'Actifs',     value: activeCount, color: '#173F7A' },
    { name: 'En attente', value: toActivate,  color: '#f59e0b' },
    { name: 'Autres',     value: otherCount,  color: '#e2e8f0' },
  ].filter((s) => s.value > 0) : [];

  const mergedKpis: AdminKpis | null = kpis ? {
    employeesTotal:       totalReal,
    employeesToActivate:  toActivate,
    filesToIntegrate:     filesStats?.transferred ?? kpis.filesToIntegrate,
    externalFilesPending: filesStats?.pending     ?? kpis.externalFilesPending,
  } : null;

  return { kpis: mergedKpis, alerts, auditLogs: auditLogs.slice(0, 6), filesStats, activityChart, pieData, activeCount, totalReal, toActivate, loading };
}

/* ─── Tooltip recharts ───────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#fff', border: '1px solid #e8edf5', borderRadius: '8px', padding: '0.5rem 0.75rem', fontSize: '0.74rem', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
      <p style={{ color: '#6b7a99', margin: 0 }}>{label}</p>
      <p style={{ color: '#173F7A', fontWeight: '700', margin: '0.15rem 0 0' }}>{payload[0].value} action{payload[0].value > 1 ? 's' : ''}</p>
    </div>
  );
}

/* ─── KPI Card ───────────────────────────────────────────────────── */
function KpiCard({ icon, label, value, sub, color, urgent }: {
  icon: React.ReactNode; label: string; value: number | string;
  sub: string; color: { bg: string; fg: string }; urgent?: boolean;
}) {
  const isUrgent = urgent && Number(value) > 0;
  return (
    <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem 1.5rem', border: `1px solid ${isUrgent ? '#fecaca' : '#e8edf5'}`, display: 'flex', flexDirection: 'column', gap: '0.75rem', position: 'relative', overflow: 'hidden' }}>
      {isUrgent && <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#ef4444', borderRadius: '14px 0 0 14px' }} />}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ background: color.bg, padding: '0.5rem', borderRadius: '10px', color: color.fg, display: 'flex' }}>{icon}</div>
        {isUrgent && <span style={{ fontSize: '0.62rem', fontWeight: '700', background: '#fee2e2', color: '#dc2626', padding: '0.2rem 0.5rem', borderRadius: '20px' }}>Action requise</span>}
      </div>
      <div>
        <div style={{ fontSize: '2rem', fontWeight: '800', color: isUrgent ? '#dc2626' : '#1a2340', lineHeight: 1, letterSpacing: '-0.04em' }}>
          {typeof value === 'number' ? value.toLocaleString('fr-FR') : value}
        </div>
        <div style={{ fontSize: '0.78rem', fontWeight: '600', color: '#374660', marginTop: '0.3rem' }}>{label}</div>
        <div style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: '0.1rem' }}>{sub}</div>
      </div>
    </div>
  );
}

/* ─── Composant principal ────────────────────────────────────────── */
export default function AdminSirhDashboard() {
  const { kpis, alerts, auditLogs, filesStats, activityChart, pieData, activeCount, totalReal, toActivate, loading } = useAdminSirhDashboard();

  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const quickLinks = [
    { label: 'Rubriques de paie',      href: '/admin/paie/administration/configuration/rubriques',   icon: <Settings size={13} /> },
    { label: 'Référentiels légaux',    href: '/admin/paie/administration/configuration/referentiels', icon: <BookOpen size={13} /> },
    { label: 'Profil entreprise',      href: '/admin/paie/administration/configuration/entreprises',  icon: <Building2 size={13} /> },
    { label: 'Intégration employés',   href: '/admin/dch/employes/integration',                       icon: <UserCheck size={13} /> },
    { label: 'Veille légale',          href: '/admin/paie/administration/veille',                     icon: <FileSearch size={13} /> },
    { label: 'Intégration des données', href: '/admin/paie/administration/integration',              icon: <RefreshCw size={13} /> },
  ];

  if (loading) {
    return (
      <div className="db-page flex items-center justify-center min-h-[60vh]">
        <Loader2 size={28} className="animate-spin" style={{ color: '#173F7A' }} />
      </div>
    );
  }

  const activationRate  = totalReal > 0 ? Math.round((activeCount / totalReal) * 100) : 100;
  const integrationRate = filesStats && filesStats.total > 0 ? Math.round((filesStats.transferred / filesStats.total) * 100) : null;

  return (
    <div className="db-page" style={{ background: '#f8fafc', minHeight: '100vh', display: 'flex', flexDirection: 'column', gap: '1.25rem', fontFamily: 'inherit' }}>

      {/* En-tête */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#1a2340', margin: 0, letterSpacing: '-0.025em' }}>Tableau de bord</h1>
          <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '0.2rem 0 0', textTransform: 'capitalize' }}>{today}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff', border: '1px solid #e8edf5', borderRadius: '10px', padding: '0.45rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: '#173F7A' }}>
          <ShieldAlert size={13} /> Admin SIRH
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
        <KpiCard icon={<Users size={17} />}        color={{ bg: '#eff6ff', fg: '#173F7A' }} label="Employés totaux"    value={totalReal > 0 ? totalReal : (kpis?.employeesTotal ?? '—')} sub={`dont ${activeCount} actifs`} />
        <KpiCard icon={<UserCheck size={17} />}    color={{ bg: '#f0fdf4', fg: '#16a34a' }} label="Employés à activer" value={kpis?.employeesToActivate ?? '—'} sub="Comptes en attente" urgent />
        <KpiCard icon={<FolderSync size={17} />}   color={{ bg: '#fffbeb', fg: '#d97706' }} label="Fichiers à intégrer" value={kpis?.filesToIntegrate ?? '—'} sub="Documents transmis par DSI" urgent />
        <KpiCard icon={<AlertTriangle size={17} />} color={{ bg: '#fef2f2', fg: '#dc2626' }} label="Fichiers en attente" value={kpis?.externalFilesPending ?? '—'} sub="SINGA & Assurance Auto" urgent />
      </div>

      {/* Graphiques + Alertes */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '1rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Area chart activité */}
          <div style={{ background: '#fff', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e8edf5', flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <h2 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>Activité de la plateforme</h2>
                <p style={{ fontSize: '0.7rem', color: '#94a3b8', margin: '0.15rem 0 0' }}>Actions enregistrées — 7 derniers jours</p>
              </div>
              <Link href="/admin/journal-activite" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: '600', color: '#173F7A', textDecoration: 'none', background: '#eff6ff', padding: '0.3rem 0.65rem', borderRadius: '8px' }}>
                Tout voir <ChevronRight size={11} />
              </Link>
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <AreaChart data={activityChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="sirhGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#173F7A" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#173F7A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="actions" stroke="#173F7A" strokeWidth={2.5} fill="url(#sirhGrad)" dot={{ fill: '#173F7A', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: '#173F7A', stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Donut employés + Barres fichiers */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>

            <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e8edf5', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
                <PieChart width={80} height={80}>
                  <Pie data={pieData.length === 0 ? [{ name: 'Vide', value: 1, color: '#e8edf5' }] : pieData} cx={36} cy={36} innerRadius={26} outerRadius={38} paddingAngle={2} dataKey="value" strokeWidth={0}>
                    {(pieData.length === 0 ? [{ color: '#e8edf5' }] : pieData).map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                </PieChart>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: '800', color: '#1a2340' }}>{activationRate}%</div>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#94a3b8', margin: '0 0 0.4rem', fontWeight: '500' }}>Taux d&apos;activation</p>
                {[
                  { label: 'Actifs',     value: activeCount,                         color: '#173F7A' },
                  { label: 'En attente', value: toActivate,                          color: '#f59e0b' },
                  { label: 'Autres',     value: totalReal - activeCount - toActivate, color: '#e2e8f0' },
                ].filter(s => s.value > 0).map(s => (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.15rem' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, display: 'inline-block', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.7rem', color: '#374660' }}>{s.label} : <strong>{s.value}</strong></span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e8edf5' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <TrendingUp size={14} style={{ color: '#173F7A' }} />
                <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#1a2340' }}>Fichiers externes</span>
              </div>
              {filesStats === null ? (
                <p style={{ fontSize: '0.7rem', color: '#94a3b8', margin: 0 }}>Données non disponibles</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    { label: 'Intégrés',   value: filesStats.transferred, color: '#22c55e' },
                    { label: 'En attente', value: filesStats.pending,     color: '#f59e0b' },
                    { label: 'En erreur',  value: filesStats.error,       color: '#ef4444' },
                  ].map((item) => (
                    <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span style={{ width: '60px', fontSize: '0.68rem', color: '#6b7a99', fontWeight: '500', flexShrink: 0 }}>{item.label}</span>
                      <div style={{ flex: 1, background: '#f1f5f9', borderRadius: '20px', height: '6px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: '20px', background: item.color, width: filesStats.total > 0 ? `${(item.value / filesStats.total) * 100}%` : '0%', transition: 'width 0.6s ease' }} />
                      </div>
                      <span style={{ fontSize: '0.72rem', fontWeight: '700', color: '#374660', width: '20px', textAlign: 'right' }}>{item.value}</span>
                    </div>
                  ))}
                  {integrationRate !== null && (
                    <p style={{ fontSize: '0.65rem', color: '#94a3b8', margin: '0.25rem 0 0', textAlign: 'right' }}>
                      Taux d&apos;intégration : <strong style={{ color: '#173F7A' }}>{integrationRate}%</strong>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Alertes système */}
        <div style={{ background: '#fff', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e8edf5', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>Alertes système</h2>
              <p style={{ fontSize: '0.7rem', color: '#94a3b8', margin: '0.15rem 0 0' }}>{alerts.length} alerte{alerts.length > 1 ? 's' : ''} active{alerts.length > 1 ? 's' : ''}</p>
            </div>
            {alerts.length > 0 && <span style={{ fontSize: '0.65rem', fontWeight: '700', background: '#fee2e2', color: '#dc2626', padding: '0.2rem 0.55rem', borderRadius: '20px' }}>{alerts.length}</span>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1, overflowY: 'auto' }}>
            {alerts.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: '#94a3b8' }}>
                <CheckCircle2 size={28} style={{ color: '#22c55e' }} />
                <span style={{ fontSize: '0.78rem', fontWeight: '500' }}>Aucune alerte active</span>
              </div>
            ) : alerts.map((alert) => {
              const s = severityStyle(alert.severity);
              return (
                <div key={alert.id} style={{ padding: '0.9rem', borderRadius: '10px', background: '#fafafa', border: '1px solid #f1f5f9', borderLeft: `3px solid ${s.bar}` }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Bell size={12} style={{ color: s.dot, flexShrink: 0 }} />
                      <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#1a2340' }}>{alert.title}</span>
                    </div>
                    <span style={{ fontSize: '0.6rem', fontWeight: '700', background: s.badge, color: s.text, padding: '0.15rem 0.45rem', borderRadius: '20px', flexShrink: 0 }}>{alert.severity}</span>
                  </div>
                  <p style={{ fontSize: '0.72rem', color: '#6b7a99', margin: 0, lineHeight: 1.5 }}>{alert.message}</p>
                  <span style={{ fontSize: '0.62rem', color: '#94a3b8', marginTop: '0.3rem', display: 'block' }}>{fmtRelative(alert.createdAt)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Accès rapide + Journal */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>

        <div style={{ background: '#fff', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e8edf5' }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#1a2340', margin: '0 0 1rem' }}>Accès rapide</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
            {quickLinks.map((link) => (
              <Link key={link.href} href={link.href}
                style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', padding: '0.7rem 0.9rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9', fontSize: '0.76rem', fontWeight: '600', color: '#374660', textDecoration: 'none' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#eff6ff'; e.currentTarget.style.color = '#173F7A'; e.currentTarget.style.borderColor = '#bfdbfe'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.color = '#374660'; e.currentTarget.style.borderColor = '#f1f5f9'; }}
              >
                <span style={{ color: '#173F7A', flexShrink: 0 }}>{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div style={{ background: '#fff', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e8edf5', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>Journal d&apos;activité</h2>
              <p style={{ fontSize: '0.7rem', color: '#94a3b8', margin: '0.15rem 0 0' }}>Dernières actions enregistrées</p>
            </div>
            <Link href="/admin/journal-activite" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: '600', color: '#173F7A', textDecoration: 'none', background: '#eff6ff', padding: '0.3rem 0.65rem', borderRadius: '8px' }}>
              Tout voir <ChevronRight size={11} />
            </Link>
          </div>
          {auditLogs.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: '#94a3b8', padding: '1rem 0' }}>
              <Clock size={26} />
              <span style={{ fontSize: '0.76rem' }}>Aucune activité récente</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              {auditLogs.map((log, i) => {
                const badge  = ACTION_BADGE[log.action ?? ''] ?? { bg: '#f1f5f9', text: '#64748b' };
                const entityLabel = MODULE_MAP[(log.entityName ?? '').toLowerCase()] ?? log.entityName ?? '—';
                const time   = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—';
                return (
                  <div key={log.id ?? i} style={{ display: 'grid', gridTemplateColumns: '40px 1fr auto', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 0', borderBottom: i < auditLogs.length - 1 ? '1px solid #f8fafc' : 'none' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: '600', color: '#6b7a99', fontVariantNumeric: 'tabular-nums' }}>{time}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.1rem' }}>
                        <span style={{ fontSize: '0.6rem', fontWeight: '700', background: badge.bg, color: badge.text, padding: '0.1rem 0.35rem', borderRadius: '4px', flexShrink: 0 }}>{log.action ?? '?'}</span>
                        <span style={{ fontSize: '0.74rem', fontWeight: '600', color: '#1a2340', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fmtAuditLine(log)}</span>
                      </div>
                      <p style={{ fontSize: '0.64rem', color: '#94a3b8', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {entityLabel} · {log.userId && log.userId !== 'string' ? log.userId : 'Système'}
                      </p>
                    </div>
                    <span style={{ fontSize: '0.6rem', color: '#94a3b8', flexShrink: 0 }}>{fmtRelative(log.timestamp)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
