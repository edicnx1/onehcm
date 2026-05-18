'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, UploadCloud } from 'lucide-react';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import { IntegrationTable } from '@/domains/paie/administration/components/IntegrationTable';
import { SirhIntegrationTable } from '@/domains/paie/administration/components/SirhIntegrationTable';
import { ImportFileModal } from '@/domains/paie/administration/components/ImportFileModal';
import { useIntegration } from '@/domains/paie/administration/hooks/useIntegration';
import { normalizeFileStatus } from '@/domains/paie/administration/types/integration.types';
import type { IntegrationTab } from '@/domains/paie/administration/types/integration.types';
import { TablePagination } from '@/components/shared/TablePagination';

const months = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

const TABS: IntegrationTab[] = ['Fichiers SINGA', 'Fichiers Assurance Auto'];

const DSI_STATUS_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'pending', label: 'En attente' },
  { value: 'processing', label: 'En cours' },
  { value: 'transferred', label: 'Transmis' },
  { value: 'error', label: 'Erreur' },
  { value: 'archived', label: 'Annulé' },
];

const ALLOWED_ROLES = new Set<string>([UserRole.DSI, UserRole.ADMIN_SIRH]);

/* ─── Vue DSI ──────────────────────────────────────────────────────── */
function DsiView() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMonth, setSelectedMonth] = useState(months[new Date().getMonth()]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedStatus, setSelectedStatus] = useState('Tous');

  const {
    activeTab, setActiveTab,
    files, loading,
    uploadFile, transferFile, validateFile, archiveFile, downloadFile,
  } = useIntegration();

  const filteredFiles = files.filter((file) => {
    const dateStr = file.receivedAt ?? file.createdAt;
    if (dateStr) {
      const date = new Date(dateStr);
      if (date.getFullYear() !== selectedYear) return false;
      if (selectedMonth !== 'Tous' && date.getMonth() !== months.indexOf(selectedMonth)) return false;
    }
    if (selectedStatus !== 'Tous' && file.status !== selectedStatus) return false;
    return true;
  });

  const itemsPerPage = 8;
  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / itemsPerPage));
  const paginatedFiles = filteredFiles.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleMonthChange = (dir: 'next' | 'prev') => {
    const idx = months.indexOf(selectedMonth);
    setSelectedMonth(dir === 'next' ? months[(idx + 1) % 12] : months[(idx - 1 + 12) % 12]);
  };

  return (
    <div className="db-page min-h-screen bg-[#f8fafc] px-8 py-10 flex flex-col gap-8 font-sans">
      {/* Header & Filtres */}
      <div className="bg-white rounded-[12px] p-8 flex flex-col gap-8 shadow-sm border border-slate-100">
        <div style={{ maxWidth: '600px' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.5rem', letterSpacing: '-0.02em' }}>
            Fourniture des fichiers externes
          </h1>
          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#475569', margin: 0, lineHeight: '1.5' }}>
            Importer les fichiers SINGA et Assurance Auto du mois et les transmettre à l&apos;Admin SIRH.
          </p>
        </div>

        <div className="flex items-center gap-6 justify-end">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium text-slate-900 ml-0.5">Période</span>
            <div className="bg-white border border-slate-300 rounded-md flex items-center h-[38px] overflow-hidden">
              <div className="flex items-center px-3 gap-3 border-r border-slate-300 h-full">
                <button onClick={() => handleMonthChange('prev')} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronLeft size={14} strokeWidth={3} />
                </button>
                <span className="text-[13px] font-semibold text-slate-700 min-w-[70px] text-center">{selectedMonth}</span>
                <button onClick={() => handleMonthChange('next')} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronRight size={14} strokeWidth={3} />
                </button>
              </div>
              <div className="bg-slate-50 px-3 h-full flex items-center gap-2 border-l border-slate-300">
                <button onClick={() => setSelectedYear((y) => y - 1)} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronLeft size={12} strokeWidth={3} />
                </button>
                <span className="text-[13px] font-bold text-slate-900 min-w-[35px] text-center">{selectedYear}</span>
                <button onClick={() => setSelectedYear((y) => y + 1)} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronRight size={12} strokeWidth={3} />
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>Par statut</label>
            <div style={{ position: 'relative' }}>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                style={{ padding: '0.45rem 2rem 0.45rem 0.75rem', border: '1px solid #d0d7e8', borderRadius: '8px', fontSize: '0.78rem', color: '#374660', outline: 'none', background: '#fff', minWidth: '130px', appearance: 'none', cursor: 'pointer' }}
              >
                {DSI_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value === '' ? 'Tous' : o.label}>{o.label}</option>
                ))}
              </select>
              <ChevronRight size={13} color="#9aaccc" style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%) rotate(90deg)', pointerEvents: 'none' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Contenu */}
      <div className="bg-white rounded-[12px] p-8 flex flex-col shadow-sm border border-slate-100 flex-1">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', gap: '2.5rem' }}>
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{ paddingBottom: '0.75rem', background: 'none', color: activeTab === tab ? '#173F7A' : '#94a3b8', fontWeight: activeTab === tab ? '700' : '600', border: 'none', borderBottom: activeTab === tab ? '3px solid #173F7A' : '3px solid transparent', fontSize: '0.9375rem', cursor: 'pointer', transition: 'all 0.2s' }}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', background: '#173F7A', color: '#fff', padding: '0.625rem 1.25rem', borderRadius: '8px', border: 'none', fontSize: '0.875rem', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 10px rgba(23,63,122,0.15)' }}
          >
            <UploadCloud size={18} />
            Importer un fichier
          </button>
        </div>

        <div style={{ margin: '0 -1rem' }}>
          <IntegrationTable
            activeTab={activeTab}
            files={paginatedFiles}
            loading={loading}
            onTransfer={transferFile}
            onValidate={validateFile}
            onArchive={archiveFile}
            onDownload={downloadFile}
          />
        </div>

        <div style={{ marginTop: '2.5rem' }}>
          <TablePagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
      </div>

      <ImportFileModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onUpload={uploadFile} />
    </div>
  );
}

/* ─── Vue Admin SIRH ────────────────────────────────────────────────
   Même layout que DSI, mais :
   - Filtre statut verrouillé sur "Transmis"
   - Pas de bouton "Importer"
   - Actions SIRH : Intégrer (validate), Télécharger, Annuler
   ─────────────────────────────────────────────────────────────────── */
function SirhView() {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMonth, setSelectedMonth] = useState(months[new Date().getMonth()]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const {
    activeTab, setActiveTab,
    files, loading,
    validateFile, downloadFile,
  } = useIntegration();

  /* Filtre côté client : uniquement les fichiers "Transmis" + période */
  const filteredFiles = files.filter((file) => {
    const status = normalizeFileStatus(file.status);
    if (status !== 'Transmis') return false;

    const dateStr = file.receivedAt ?? file.createdAt ?? file.uploadedAt;
    if (dateStr) {
      const date = new Date(dateStr);
      if (date.getFullYear() !== selectedYear) return false;
      if (date.getMonth() !== months.indexOf(selectedMonth)) return false;
    }
    return true;
  });

  const itemsPerPage = 8;
  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / itemsPerPage));
  const paginatedFiles = filteredFiles.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleMonthChange = (dir: 'next' | 'prev') => {
    const idx = months.indexOf(selectedMonth);
    setSelectedMonth(dir === 'next' ? months[(idx + 1) % 12] : months[(idx - 1 + 12) % 12]);
  };

  return (
    <div className="db-page min-h-screen bg-[#f8fafc] px-8 py-10 flex flex-col gap-8 font-sans">
      {/* Header & Filtres */}
      <div className="bg-white rounded-[12px] p-8 flex flex-col gap-8 shadow-sm border border-slate-100">
        <div style={{ maxWidth: '600px' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.5rem', letterSpacing: '-0.02em' }}>
            Intégration des fichiers externes
          </h1>
          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#475569', margin: 0, lineHeight: '1.5' }}>
            Fichiers SINGA et Assurance Auto transmis par la DSI et en attente d&apos;intégration.
          </p>
        </div>

        <div className="flex items-center gap-6 justify-end">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-medium text-slate-900 ml-0.5">Période</span>
            <div className="bg-white border border-slate-300 rounded-md flex items-center h-[38px] overflow-hidden">
              <div className="flex items-center px-3 gap-3 border-r border-slate-300 h-full">
                <button onClick={() => handleMonthChange('prev')} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronLeft size={14} strokeWidth={3} />
                </button>
                <span className="text-[13px] font-semibold text-slate-700 min-w-[70px] text-center">{selectedMonth}</span>
                <button onClick={() => handleMonthChange('next')} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronRight size={14} strokeWidth={3} />
                </button>
              </div>
              <div className="bg-slate-50 px-3 h-full flex items-center gap-2 border-l border-slate-300">
                <button onClick={() => setSelectedYear((y) => y - 1)} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronLeft size={12} strokeWidth={3} />
                </button>
                <span className="text-[13px] font-bold text-slate-900 min-w-[35px] text-center">{selectedYear}</span>
                <button onClick={() => setSelectedYear((y) => y + 1)} className="text-slate-400 hover:text-blue-700 transition-colors">
                  <ChevronRight size={12} strokeWidth={3} />
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Contenu */}
      <div className="bg-white rounded-[12px] p-8 flex flex-col shadow-sm border border-slate-100 flex-1">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', gap: '2.5rem' }}>
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{ paddingBottom: '0.75rem', background: 'none', color: activeTab === tab ? '#173F7A' : '#94a3b8', fontWeight: activeTab === tab ? '700' : '600', border: 'none', borderBottom: activeTab === tab ? '3px solid #173F7A' : '3px solid transparent', fontSize: '0.9375rem', cursor: 'pointer', transition: 'all 0.2s' }}
              >
                {tab}
              </button>
            ))}
          </div>
          {/* Pas de bouton "Importer" pour SIRH */}
        </div>

        <div style={{ margin: '0 -1rem' }}>
          <SirhIntegrationTable
            activeTab={activeTab}
            files={paginatedFiles}
            loading={loading}
            onConsult={(id) => downloadFile(id)}
            onValidate={validateFile}
            onDownload={downloadFile}
          />
        </div>

        <div style={{ marginTop: '2.5rem' }}>
          <TablePagination page={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
      </div>
    </div>
  );
}

/* ─── Page principale ─────────────────────────────────────────────── */
export default function IntegrationPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const role = user?.role ?? '';

  useEffect(() => {
    if (!ALLOWED_ROLES.has(role)) {
      router.replace('/admin/dashboard');
    }
  }, [role, router]);

  if (!ALLOWED_ROLES.has(role)) return null;

  if (role === UserRole.ADMIN_SIRH) return <SirhView />;
  return <DsiView />;
}
