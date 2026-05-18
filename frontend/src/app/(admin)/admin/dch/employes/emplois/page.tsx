'use client';

import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { EmployeModal } from '@/domains/dch/employees/components/EmployeModal';
import { EmployesTable } from '@/domains/dch/employees/components/EmployesTable';
import { IntegrationEmployeModal } from '@/domains/dch/employees/components/IntegrationEmployeModal';
import { useEmployes } from '@/domains/dch/employees/hooks/useEmployes';
import { usePendingEmployes } from '@/domains/dch/employees/hooks/usePendingEmployes';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { UserRole } from '@/domains/shared/auth/types/auth.types';
import type { Employee } from '@/domains/dch/employees/types/employes.types';
import type { PendingEmployee } from '@/domains/dch/employees/hooks/usePendingEmployes';

const STATUS_OPTIONS = ['Tous', 'Actif', 'Inactif', "Période d'essai", 'En congé', 'Suspendu', 'Licencié', 'Retraité', 'À compléter'];

function PageBtn({ n, active, onClick }: { n: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{ width: '28px', height: '28px', border: 'none', cursor: 'pointer', background: active ? '#1a3a6b' : '#f1f5f9', color: active ? '#fff' : '#374660', borderRadius: '50%', fontSize: '0.75rem', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      {n}
    </button>
  );
}

export default function GestionEmployesPage() {
  const router = useRouter();
  /* Lit le rôle côté client uniquement (évite l'écart SSR/hydratation Zustand) */
  const [isAdminSirh, setIsAdminSirh] = useState(false);
  useEffect(() => {
    const check = () =>
      setIsAdminSirh(
        useAuthStore.getState().user?.role === UserRole.ADMIN_SIRH
      );
    check();
    return useAuthStore.subscribe(check);
  }, []);

  const {
    employees, isLoading, error, pagination, filters, agenceMap,
    goToPage, handleSearch, handleFilter,
    downloadPdf, changeStatus, refetch,
  } = useEmployes();

  /* ── État modal création/édition ─────────────────────────────── */
  const [modalOpen, setModalOpen]       = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);

  /* ── État modal intégration (Admin SIRH uniquement) ──────────── */
  const [integrationOpen, setIntegrationOpen]       = useState(false);
  const [integratingEmp, setIntegratingEmp]         = useState<PendingEmployee | null>(null);
  const { isGenerating, isIntegrating, generateMatricule, integrateEmployee } = usePendingEmployes(isAdminSirh);

  const navPage = (dir: number) => {
    const next = pagination.page + dir;
    if (next >= 1 && next <= pagination.totalPages) goToPage(next);
  };

  const openCreate = () => { setEditEmployee(null); setModalOpen(true); };
  const openEdit   = (emp: Employee) => { setEditEmployee(emp); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditEmployee(null); };

  /* Convertit un Employee vers PendingEmployee pour le modal intégration */
  const openIntegration = (emp: Employee) => {
    setIntegratingEmp({
      id:            emp.id,
      nom:           emp.nom,
      prenom:        emp.prenom,
      email:         emp.email ?? null,
      status:        emp.status ?? 'inactive',
      contractType:  emp.typeContrat,
      hireDate:      emp.dateEmbauche,
      tempMatricule: emp.matricule,
    });
    setIntegrationOpen(true);
  };

  const closeIntegration = () => { setIntegrationOpen(false); setIntegratingEmp(null); };

  return (
    <div className="db-page">
      <div style={{ background: '#fff', borderRadius: '10px', padding: '1.75rem', border: '1px solid #e8edf5' }}>

        {/* Titre + bouton Ajouter (masqué pour Admin SIRH) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1a2340', margin: '0 0 0.2rem' }}>
              Gestion des employés
            </h1>
            <p style={{ fontSize: '0.75rem', color: '#6b7a99', margin: 0 }}>
              Gérer les fiches employés, importer et mettre à jour les données du personnel.
            </p>
          </div>
          {!isAdminSirh && (
            <button
              onClick={openCreate}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem', background: '#1a3a6b', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              <Plus size={14} /> Ajouter un employé
            </button>
          )}
        </div>

        {/* Filtres */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <input
              type="text"
              placeholder="Chercher un employé…"
              value={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
              style={{ width: '100%', padding: '0.5rem 1rem 0.5rem 2.5rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', outline: 'none', color: '#1a2340' }}
            />
            <Search size={14} color="#9aaccc" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>Par Agence</label>
            <input
              type="text"
              placeholder="Toutes"
              value={filters.agence}
              onChange={(e) => handleFilter('agence', e.target.value)}
              style={{ padding: '0.45rem 0.75rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', color: '#374660', outline: 'none', background: '#fff', minWidth: '120px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>Par Statut</label>
            <div style={{ position: 'relative' }}>
              <select
                value={filters.status}
                onChange={(e) => handleFilter('status', e.target.value === 'Tous' ? '' : e.target.value)}
                style={{ padding: '0.45rem 2rem 0.45rem 0.75rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', color: '#374660', outline: 'none', background: '#fff', minWidth: '120px', appearance: 'none', cursor: 'pointer' }}
              >
                {STATUS_OPTIONS.map((s) => <option key={s} value={s === 'Tous' ? '' : s}>{s}</option>)}
              </select>
              <span style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.6rem', color: '#9aaccc', pointerEvents: 'none' }}>▼</span>
            </div>
          </div>
        </div>

        {/* Erreur */}
        {error && (
          <div style={{ padding: '1rem', background: '#fef2f2', borderRadius: '8px', color: '#ef4444', fontSize: '0.8rem', marginBottom: '1rem' }}>
            {error}
            <button onClick={refetch} style={{ marginLeft: '1rem', fontWeight: '700', color: '#1a3a6b', background: 'none', border: 'none', cursor: 'pointer' }}>Réessayer</button>
          </div>
        )}

        {/* Table */}
        <EmployesTable
          employees={employees}
          agenceMap={agenceMap}
          isLoading={isLoading}
          isAdminSirh={isAdminSirh}
          onView={(emp) => router.push(`/admin/dch/employes/emplois/fiche?id=${emp.id}`)}
          onEdit={openEdit}
          onDownloadPdf={(id) => void downloadPdf(id)}
          onChangeStatus={(id, status) => void changeStatus(id, status)}
          onIntegrate={isAdminSirh ? openIntegration : undefined}
        />

        {/* Pagination */}
        {!isLoading && pagination.totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.35rem', marginTop: '1.5rem' }}>
            <button onClick={() => navPage(-1)} disabled={pagination.page === 1}
              style={{ border: 'none', background: 'none', cursor: pagination.page === 1 ? 'default' : 'pointer', color: pagination.page === 1 ? '#cbd5e1' : '#6b7a99', fontSize: '1rem' }}>←</button>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((n) => (
              <PageBtn key={n} n={n} active={n === pagination.page} onClick={() => goToPage(n)} />
            ))}
            <button onClick={() => navPage(1)} disabled={pagination.page === pagination.totalPages}
              style={{ border: 'none', background: 'none', cursor: pagination.page === pagination.totalPages ? 'default' : 'pointer', color: pagination.page === pagination.totalPages ? '#cbd5e1' : '#6b7a99', fontSize: '1rem' }}>→</button>
          </div>
        )}
      </div>

      {/* Modal créer / modifier (non-Admin SIRH) */}
      {!isAdminSirh && (
        <EmployeModal
          isOpen={modalOpen}
          onClose={closeModal}
          onSuccess={refetch}
          editEmployee={editEmployee}
        />
      )}

      {/* Modal intégration (Admin SIRH) */}
      <IntegrationEmployeModal
        isOpen={integrationOpen}
        employee={integratingEmp}
        isGenerating={isGenerating}
        isIntegrating={isIntegrating}
        onClose={closeIntegration}
        onGenerateMatricule={generateMatricule}
        onSubmit={async (id, payload) => {
          const ok = await integrateEmployee(id, payload);
          if (ok) refetch();
          return ok;
        }}
      />
    </div>
  );
}
