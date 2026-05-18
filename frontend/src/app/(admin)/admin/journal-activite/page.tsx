'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  AlignJustify, ChevronLeft, ChevronRight, Download,
  Loader2, Search, RefreshCw, CheckCircle2, AlertTriangle,
} from 'lucide-react';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';

interface AuditLog {
  id?: string | number | null;
  userId?: string | null;
  action?: string | null;
  entityName?: string | null;
  entityId?: string | null;
  newValues?: string | null;
  oldValues?: string | null;
  timestamp?: string | null;
}

/* ─── Mappings ───────────────────────────────────────────────────── */
const ACTOR_MAP: Record<string, string> = {
  admin_sirh: 'Admin SIRH', gestionnaire_paie: 'Gestionnaire Paie',
  chef_secteur: 'Chef de Secteur', correspondant_rh: 'Correspondant RH',
  chef_service_paie: 'Chef Service Paie', dfc: 'DFC', dsi: 'DSI',
  employe: 'Employé', system: 'Système',
};

const MODULE_MAP: Record<string, string> = {
  employees: 'Employés', 'external-files': 'Intégration', auth: 'Sécurité',
  'payroll-config': 'Paramétrage paie', 'regulatory-watch': 'Veille légale',
  rubriques: 'Paramétrage paie', referentiels: 'Référentiels',
  entreprises: 'Entreprise', leaves: 'Congés', overtime: 'Heures Sup.',
  'payroll-run': 'Paie', bulletins: 'Paie', virements: 'Virements',
};

const ACTION_LABEL_MAP: Record<string, Record<string, string>> = {
  employees:           { POST: 'Activation de compte',          PUT: 'Modification fiche employé', DELETE: 'Suppression employé' },
  'external-files':    { POST: 'Import fichier externe',        PATCH: 'Mise à jour fichier',       DELETE: 'Suppression fichier' },
  auth:                { POST: 'Connexion',                     DELETE: 'Déconnexion' },
  'payroll-config':    { POST: 'Ajout rubrique de paie',        PUT: 'Modification rubrique',       DELETE: 'Suppression rubrique' },
  'payroll-run':       { POST: 'Lancement de la paie',          PATCH: 'Validation paie' },
  leaves:              { POST: 'Demande de congé',              PATCH: 'Validation congé',          DELETE: 'Refus congé' },
  'regulatory-watch':  { POST: 'Import document de veille',     PATCH: 'Archivage document' },
  referentiels:        { POST: 'Ajout référentiel',             PUT: 'Modification référentiel' },
  entreprises:         { POST: 'Création entreprise',           PUT: 'Modification entreprise' },
};

const ACTION_BADGE: Record<string, { bg: string; text: string }> = {
  POST:   { bg: '#dcfce7', text: '#166534' },
  PUT:    { bg: '#dbeafe', text: '#1d4ed8' },
  PATCH:  { bg: '#dbeafe', text: '#1d4ed8' },
  DELETE: { bg: '#fee2e2', text: '#991b1b' },
  Login:  { bg: '#f3e8ff', text: '#7c3aed' },
};

/* ─── Helpers ────────────────────────────────────────────────────── */
function fmtActor(userId?: string | null): string {
  if (!userId || userId === 'string') return 'Système';
  const lower = userId.toLowerCase();
  for (const [k, v] of Object.entries(ACTOR_MAP)) {
    if (lower.includes(k.replace('_', ''))) return v;
  }
  // Email → Prénom Nom
  const emailMatch = userId.match(/^([^@]+)/);
  if (emailMatch) {
    return emailMatch[1].split(/[._-]/).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
  }
  return userId;
}

function fmtModule(entity?: string | null): string {
  if (!entity || entity === 'string') return '—';
  return MODULE_MAP[entity.toLowerCase()] ?? entity;
}

function fmtActionLabel(action?: string | null, entity?: string | null): string {
  if (!action || action === 'string') return '—';
  const e = (entity ?? '').toLowerCase();
  return ACTION_LABEL_MAP[e]?.[action] ?? (
    action === 'POST' ? 'Création' :
    action === 'PUT' || action === 'PATCH' ? 'Modification' :
    action === 'DELETE' ? 'Suppression' : action
  );
}

function fmtDetail(log: AuditLog): string {
  if (log.newValues && log.newValues !== 'string') {
    try {
      const v = JSON.parse(log.newValues) as Record<string, unknown>;
      if (v.description) return String(v.description);
      if (v.count) return `${v.count} éléments traités`;
      if (v.name ?? v.nom) return String(v.name ?? v.nom);
    } catch { /* non JSON */ }
    if (log.newValues.length < 60) return log.newValues;
  }
  if (log.entityId && log.entityId !== 'string') return `ID ${log.entityId}`;
  return '—';
}

function isFailure(log: AuditLog): boolean {
  const haystack = [log.action, log.entityName, log.newValues, log.oldValues]
    .join(' ').toLowerCase();
  return haystack.includes('fail') || haystack.includes('error') || haystack.includes('échec');
}

function fmtTime(ts?: string | null): string {
  if (!ts) return '—';
  try { return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  catch { return '—'; }
}

function fmtFullDate(ts?: string | null): string {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  } catch { return ts; }
}

/* ─── Groupement par jour ────────────────────────────────────────── */
interface DayGroup { label: string; dateKey: string; logs: AuditLog[] }

function groupByDay(logs: AuditLog[]): DayGroup[] {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const map = new Map<string, AuditLog[]>();
  for (const log of logs) {
    if (!log.timestamp) continue;
    const key = log.timestamp.slice(0, 10); // YYYY-MM-DD
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(log);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, entries]) => {
      const d = new Date(`${key}T12:00:00`);
      const isToday     = d.toDateString() === today.toDateString();
      const isYesterday = d.toDateString() === yesterday.toDateString();
      const full = fmtFullDate(`${key}T12:00:00`);
      const prefix = isToday ? "Aujourd'hui" : isYesterday ? 'Hier' : '';
      return {
        label: prefix ? `${prefix} - ${full}` : full,
        dateKey: key,
        logs: [...entries].sort((a, b) =>
          new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime()
        ),
      };
    });
}

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

/* ─── Page ───────────────────────────────────────────────────────── */
export default function JournalActivitePage() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const now = new Date();
  const [period,      setPeriod]      = useState({ month: now.getMonth(), year: now.getFullYear() });
  const [search,      setSearch]      = useState('');
  const [actorFilter, setActorFilter] = useState('Tous');
  const [logs,        setLogs]        = useState<AuditLog[]>([]);
  const [loading,     setLoading]     = useState(true);

  const handle401 = useCallback((err: unknown): boolean => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      logout(); router.push('/login'); return true;
    }
    return false;
  }, [logout, router]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const from = new Date(period.year, period.month, 1).toISOString();
      const to   = new Date(period.year, period.month + 1, 0, 23, 59, 59).toISOString();
      const res  = await axiosInstance.get('/v1/audit', { params: { from, to, pageSize: 500, page: 1 } });
      const raw  = res.data;
      const list: AuditLog[] = Array.isArray(raw) ? raw
        : Array.isArray(raw?.items) ? raw.items
        : Array.isArray(raw?.data)  ? raw.data
        : [];
      setLogs(list.filter((l) => l.userId !== 'string' && l.action !== 'string' && !!l.timestamp));
    } catch (err) {
      if (!handle401(err)) setLogs([]);
    } finally { setLoading(false); }
  }, [period, handle401]);

  useEffect(() => { void fetchLogs(); }, [fetchLogs]);

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  /* Acteurs uniques */
  const actors = useMemo(() => {
    const s = new Set(['Tous']);
    logs.forEach((l) => s.add(fmtActor(l.userId)));
    return Array.from(s);
  }, [logs]);

  /* Filtrage flat */
  const filtered = useMemo(() => logs.filter((l) => {
    if (actorFilter !== 'Tous' && fmtActor(l.userId) !== actorFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = [l.userId, l.action, l.entityName, l.entityId, l.newValues].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }), [logs, actorFilter, search]);

  /* Réinitialise la page quand les filtres ou la période changent */
  useEffect(() => { setPage(1); }, [filtered, period]);

  const totalPages  = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageSlice   = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const groups      = useMemo(() => groupByDay(pageSlice), [pageSlice]);

  const prevMonth = () => setPeriod((p) => p.month === 0 ? { month: 11, year: p.year - 1 } : { ...p, month: p.month - 1 });
  const nextMonth = () => setPeriod((p) => p.month === 11 ? { month: 0, year: p.year + 1 } : { ...p, month: p.month + 1 });

  /* ─── styles partagés ─── */
  const thS: React.CSSProperties = {
    padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: '700',
    color: '#374660', background: '#f8fafc', textAlign: 'left',
    borderBottom: '2px solid #e8edf5', whiteSpace: 'nowrap',
  };
  const tdS: React.CSSProperties = {
    padding: '0.85rem 1rem', fontSize: '0.78rem',
    color: '#374660', borderBottom: '1px solid #f1f5f9', verticalAlign: 'middle',
  };

  return (
    <>
      <style>{`@media print { .no-print { display: none !important; } }`}</style>

      <div className="db-page" style={{ background: '#f8fafc', minHeight: '100vh', padding: '2rem 2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'inherit' }}>

        {/* Titre */}
        <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1a2340', margin: 0, letterSpacing: '-0.025em' }}>
          Journal d&apos;activité
        </h1>

        {/* Filtres */}
        <div className="no-print" style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>

          {/* Recherche */}
          <div style={{ flex: '1 1 220px', maxWidth: '340px' }}>
            <div style={{ fontSize: '0.62rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.3rem' }}>Rechercher</div>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: '0.7rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Chercher une activité..."
                style={{ width: '100%', padding: '0.6rem 0.75rem 0.6rem 2.1rem', border: '1px solid #d0d7e8', borderRadius: '10px', fontSize: '0.82rem', color: '#374660', outline: 'none', background: '#fff', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Période */}
          <div>
            <div style={{ fontSize: '0.62rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.3rem' }}>Période</div>
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #d0d7e8', borderRadius: '10px', background: '#fff', height: '40px', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', padding: '0 0.75rem', gap: '0.5rem', borderRight: '1px solid #e8edf5', height: '100%' }}>
                <button onClick={prevMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex' }}><ChevronLeft size={13} strokeWidth={3} /></button>
                <span style={{ fontSize: '0.82rem', fontWeight: '600', color: '#374660', minWidth: '72px', textAlign: 'center' }}>{MONTHS[period.month]}</span>
                <button onClick={nextMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex' }}><ChevronRight size={13} strokeWidth={3} /></button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', padding: '0 0.75rem', gap: '0.4rem', height: '100%' }}>
                <button onClick={() => setPeriod((p) => ({ ...p, year: p.year - 1 }))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex' }}><ChevronLeft size={12} strokeWidth={3} /></button>
                <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#374660', minWidth: '36px', textAlign: 'center' }}>{period.year}</span>
                <button onClick={() => setPeriod((p) => ({ ...p, year: p.year + 1 }))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex' }}><ChevronRight size={12} strokeWidth={3} /></button>
              </div>
            </div>
          </div>

          {/* Par acteur */}
          <div>
            <div style={{ fontSize: '0.62rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.3rem' }}>Par acteur</div>
            <div style={{ position: 'relative' }}>
              <select value={actorFilter} onChange={(e) => setActorFilter(e.target.value)}
                style={{ padding: '0.6rem 2rem 0.6rem 0.85rem', border: '1px solid #d0d7e8', borderRadius: '10px', fontSize: '0.82rem', color: '#374660', outline: 'none', background: '#fff', appearance: 'none', cursor: 'pointer', minWidth: '150px', height: '40px' }}>
                {actors.map((a) => <option key={a}>{a}</option>)}
              </select>
              <ChevronRight size={12} color="#9aaccc" style={{ position: 'absolute', right: '0.65rem', top: '50%', transform: 'translateY(-50%) rotate(90deg)', pointerEvents: 'none' }} />
            </div>
          </div>

          {/* Actualiser */}
          <button onClick={() => void fetchLogs()}
            style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', background: '#fff', border: '1px solid #d0d7e8', borderRadius: '10px', padding: '0 1rem', height: '40px', fontSize: '0.78rem', fontWeight: '600', color: '#374660', cursor: 'pointer' }}>
            <RefreshCw size={13} /> Actualiser
          </button>

          <div style={{ marginLeft: 'auto', fontSize: '0.75rem', color: '#94a3b8', fontWeight: '500', alignSelf: 'center' }}>
            {filtered.length} entrée{filtered.length > 1 ? 's' : ''}
          </div>
        </div>

        {/* Onglet */}
        <div style={{ borderBottom: '2px solid #e8edf5' }}>
          <button style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', paddingBottom: '0.75rem', background: 'none', border: 'none', borderBottom: '3px solid #1a2340', marginBottom: '-2px', fontSize: '0.9rem', fontWeight: '700', color: '#1a2340', cursor: 'default' }}>
            <AlignJustify size={15} /> Tous
          </button>
        </div>

        {/* Contenu */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '6rem', gap: '0.75rem', color: '#94a3b8' }}>
            <Loader2 size={24} className="animate-spin" style={{ color: '#173F7A' }} />
            <span style={{ fontSize: '0.85rem' }}>Chargement du journal…</span>
          </div>
        ) : groups.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6rem', gap: '0.5rem', color: '#94a3b8' }}>
            <AlignJustify size={32} />
            <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>Aucune activité pour cette période.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {groups.map((group) => (
              <section key={group.dateKey}>
                <h2 style={{ fontSize: '1rem', fontWeight: '700', color: '#1a2340', margin: '0 0 1rem', textTransform: 'capitalize' }}>
                  {group.label}
                </h2>
                <div style={{ background: '#fff', border: '1px solid #e8edf5', borderRadius: '12px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ ...thS, width: '70px'  }}>Heure</th>
                        <th style={{ ...thS, width: '140px' }}>Acteur</th>
                        <th style={{ ...thS, width: '200px' }}>Action réalisée</th>
                        <th style={{ ...thS, width: '130px' }}>Module</th>
                        <th style={thS}>Détail</th>
                        <th style={{ ...thS, width: '90px', textAlign: 'center' }}>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.logs.map((log, i) => {
                        const failed = isFailure(log);
                        const badge  = ACTION_BADGE[log.action ?? ''] ?? { bg: '#f1f5f9', text: '#475569' };
                        return (
                          <tr key={log.id ?? i}
                            style={{ background: '#fff' }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = '#fafcff')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                          >
                            <td style={{ ...tdS, fontVariantNumeric: 'tabular-nums', color: '#6b7a99', fontWeight: '600' }}>
                              {fmtTime(log.timestamp)}
                            </td>
                            <td style={{ ...tdS, fontWeight: '600', color: '#1a2340' }}>
                              {fmtActor(log.userId)}
                            </td>
                            <td style={tdS}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ fontSize: '0.68rem', fontWeight: '700', background: badge.bg, color: badge.text, padding: '0.15rem 0.45rem', borderRadius: '4px', flexShrink: 0 }}>
                                  {log.action ?? '?'}
                                </span>
                                {fmtActionLabel(log.action, log.entityName)}
                              </div>
                            </td>
                            <td style={{ ...tdS, color: '#6b7a99' }}>{fmtModule(log.entityName)}</td>
                            <td style={{ ...tdS, color: '#6b7a99', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {fmtDetail(log)}
                            </td>
                            <td style={{ ...tdS, textAlign: 'center' }}>
                              {failed ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: '700', color: '#dc2626', background: '#fee2e2', padding: '0.25rem 0.6rem', borderRadius: '20px' }}>
                                  <AlertTriangle size={10} /> Échec
                                </span>
                              ) : (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: '700', color: '#166534', background: '#dcfce7', padding: '0.25rem 0.6rem', borderRadius: '20px' }}>
                                  <CheckCircle2 size={10} /> Succès
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Pagination + Export */}
        {!loading && filtered.length > 0 && (
          <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>

            {/* Pagination */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #e2e8f0', background: page === 1 ? '#f8fafc' : '#fff', color: page === 1 ? '#c0ccdc' : '#374660', cursor: page === 1 ? 'not-allowed' : 'pointer' }}
              >
                <ChevronLeft size={15} />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1)
                .reduce<(number | '…')[]>((acc, n, idx, arr) => {
                  if (idx > 0 && n - (arr[idx - 1] as number) > 1) acc.push('…');
                  acc.push(n);
                  return acc;
                }, [])
                .map((n, i) =>
                  n === '…' ? (
                    <span key={`ellipsis-${i}`} style={{ width: '34px', textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>…</span>
                  ) : (
                    <button
                      key={n}
                      onClick={() => setPage(n as number)}
                      style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid', borderColor: page === n ? '#173F7A' : '#e2e8f0', background: page === n ? '#173F7A' : '#fff', color: page === n ? '#fff' : '#374660', fontSize: '0.8rem', fontWeight: page === n ? '700' : '500', cursor: 'pointer' }}
                    >
                      {n}
                    </button>
                  )
                )}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #e2e8f0', background: page === totalPages ? '#f8fafc' : '#fff', color: page === totalPages ? '#c0ccdc' : '#374660', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}
              >
                <ChevronRight size={15} />
              </button>

              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '0.25rem' }}>
                Page {page} / {totalPages} · {filtered.length} entrée{filtered.length > 1 ? 's' : ''}
              </span>
            </div>

            {/* Export PDF */}
            <button onClick={() => window.print()}
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: '#173F7A', color: '#fff', padding: '0.65rem 1.25rem', borderRadius: '10px', border: 'none', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 12px rgba(23,63,122,0.15)' }}>
              <Download size={14} /> Exporter le rapport PDF
            </button>

          </div>
        )}

      </div>
    </>
  );
}
