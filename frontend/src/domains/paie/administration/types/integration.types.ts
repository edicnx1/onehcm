export interface ExternalFile {
  id: number;
  filename?: string;
  name?: string;      // alias possible du backend
  fileType?: string;  // SINGA | ASSUR_AUTO
  receivedAt?: string;
  createdAt?: string;
  uploadedAt?: string; // date réelle du backend SEEG
  period?: string;    // période de couverture
  recordCount?: number;
  size?: number | string;
  sizeBytes?: number | string; // taille réelle en octets du backend SEEG
  status?: string;    // pending | processing | transferred | error | archived
}

/* ── Onglets ─────────────────────────────────────────────────── */
export type IntegrationTab = 'Fichiers SINGA' | 'Fichiers Assurance Auto';

/* ── Normalisation statut API → FR ──────────────────────────── */
const STATUS_MAP: Record<string, string> = {
  pending:     'En attente',
  processing:  'En cours',
  in_progress: 'En cours',
  transferred: 'Transmis',
  integrated:  'Transmis',
  error:       'Erreur',
  archived:    'Annulé',
};

export function normalizeFileStatus(s?: string | null): string {
  if (!s) return 'En attente';
  return STATUS_MAP[s.toLowerCase()] ?? s;
}

/* ── Styles badges ──────────────────────────────────────────── */
export function getFileStatusStyle(status: string): React.CSSProperties {
  switch (status) {
    case 'En cours':    return { background: '#dbeafe', color: '#1d4ed8' };
    case 'Transmis':    return { background: '#dcfce7', color: '#166534' };
    case 'Intégré':     return { background: '#dcfce7', color: '#166534' };
    case 'Erreur':      return { background: '#fee2e2', color: '#991b1b' };
    case 'Annulé':      return { background: '#fee2e2', color: '#991b1b' };
    case 'Archivé':     return { background: '#fee2e2', color: '#991b1b' };
    case 'En attente':  return { background: '#fef9c3', color: '#854d0e' };
    default:            return { background: '#f1f5f9', color: '#64748b' };
  }
}

/* ── Détection du type de fichier depuis le nom ──────────────── */
export function detectFileType(file: ExternalFile): 'SINGA' | 'ASSUR_AUTO' | 'OTHER' {
  const name = (file.filename ?? file.name ?? '').toUpperCase();
  if (name.startsWith('SINGA')) return 'SINGA';
  if (name.startsWith('ASSUR') || name.startsWith('AUTO')) return 'ASSUR_AUTO';
  if (file.fileType) {
    const ft = file.fileType.toUpperCase();
    if (ft.includes('SINGA')) return 'SINGA';
    if (ft.includes('ASSUR') || ft.includes('AUTO')) return 'ASSUR_AUTO';
  }
  return 'OTHER';
}

/* ── Formatage de la date reçue ─────────────────────────────── */
export function fmtReceived(file: ExternalFile): string {
  const d = file.receivedAt ?? file.createdAt;
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).replace(',', '');
  } catch { return d; }
}

/* ── Anciens types conservés pour compatibilité ─────────────── */
export type IntegrationStatus = 'Contrôle' | 'Intégré' | 'Erreur';
export type AnomalyStatus = 'Aucune' | 'Incohérence des données' | 'Impact paie anormal';

export function getStatusStyle(status: string) {
  if (status === 'Transmis' || status === 'Intégré') {
    return { background: '#DCFCE7', color: '#166534', dot: '#166534' };
  }
  if (status === 'En attente' || status === 'pending') {
    return { background: '#FFEDD5', color: '#9A3412', dot: '#9A3412' };
  }
  return { background: '#f1f5f9', color: '#64748b', dot: '#64748b' };
}

export function getAnomalyStyle(anomaly: AnomalyStatus) {
  switch (anomaly) {
    case 'Aucune':
      return { background: '#22c55e', color: '#fff', dot: '#fff' };
    case 'Incohérence des données':
      return { background: '#ef4444', color: '#fff', dot: '#fff' };
    case 'Impact paie anormal':
      return { background: '#f59e0b', color: '#fff', dot: '#fff' };
    default:
      return { background: '#f1f5f9', color: '#64748b', dot: '#64748b' };
  }
}

export function generateFileName(tab: IntegrationTab, date: string, suffix?: string): string {
  const isSinga = tab === 'Fichiers SINGA';
  const prefix = isSinga ? 'SINGA' : 'ASSUR_AUTO';
  const monthMap: Record<string, string> = { '11': 'Novembre', '10': 'Octobre', '09': 'Septembre' };
  try {
    const parts = date.split(' ')[0].split('/');
    const [d, m, y] = parts;
    return `${prefix}_${monthMap[m] ?? 'Mois'}_${y}_${d}${m}${y}${suffix ?? ''}.txt`;
  } catch {
    return `${prefix}_DOCUMENT_${date.replace(/[/ ]/g, '_')}.txt`;
  }
}

