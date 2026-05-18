'use client';

import { useState } from 'react';
import { Plus, Search } from 'lucide-react';

import { ReferentielsTable } from '@/domains/paie/administration/components/ReferentielsTable';
import { ReferentielsModal } from '@/domains/paie/administration/components/ReferentielsModal';
import { ReferentielDetailModal } from '@/domains/paie/administration/components/ReferentielDetailModal';
import { useReferentiels } from '@/domains/paie/administration/hooks/useReferentiels';
import {
  PARTY_OPTIONS,
  STATUS_FILTER_OPTIONS,
  type ContributionRate,
} from '@/domains/paie/administration/types/referentiels.types';

/* ── Sélect filtre ─────────────────────────────────────────────── */
function FilterSelect({ label, value, options, onChange }: {
  label: string; value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
      <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>{label}</label>
      <div style={{ position: 'relative' }}>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ padding: '0.45rem 2rem 0.45rem 0.75rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', color: '#374660', outline: 'none', background: '#fff', cursor: 'pointer', minWidth: '120px', appearance: 'none' }}
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.6rem', color: '#9aaccc', pointerEvents: 'none' }}>▼</span>
      </div>
    </div>
  );
}

/* ── Bouton de pagination ──────────────────────────────────────── */
function PageBtn({ n, active, onClick }: { n: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{ width: '32px', height: '32px', border: 'none', cursor: 'pointer', background: active ? '#1a3a6b' : '#f1f5f9', color: active ? '#fff' : '#374660', borderRadius: '50%', fontSize: '0.8rem', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      {n}
    </button>
  );
}

/* ── Page principale ───────────────────────────────────────────── */
export default function ReferentielsPage() {
  const {
    items, isLoading, error, pagination, filters,
    goToPage, handleSearch, handleFilter,
    deleteItem, refetch,
  } = useReferentiels();

  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ContributionRate | null>(null);

  const openDetail = (item: ContributionRate) => {
    setSelectedItem(item);
    setDetailOpen(true);
  };

  const openEdit = (item: ContributionRate) => {
    setSelectedItem(item);
    setDetailOpen(false);
    setFormOpen(true);
  };

  const openCreate = () => {
    setSelectedItem(null);
    setFormOpen(true);
  };

  const navPage = (dir: number) => {
    const next = pagination.page + dir;
    if (next >= 1 && next <= pagination.totalPages) goToPage(next);
  };

  return (
    <div className="db-page">
      <div style={{ background: '#fff', borderRadius: '10px', padding: '1.75rem', border: '1px solid #e8edf5' }}>

        {/* Titre + bouton */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1a2340', margin: '0 0 0.2rem' }}>
              Référentiels légaux et réglementaires
            </h1>
            <p style={{ fontSize: '0.75rem', color: '#6b7a99', margin: 0 }}>
              Gérer les règles légales et sociales utilisées dans le calcul de la paie.
            </p>
          </div>
          <button
            onClick={openCreate}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem', background: '#1a3a6b', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            <Plus size={14} /> Ajouter une règle
          </button>
        </div>

        {/* Barre de recherche + filtres */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <input
              type="text"
              placeholder="Chercher une règle..."
              value={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
              style={{ width: '100%', padding: '0.5rem 1rem 0.5rem 2.5rem', border: '1px solid #d0d7e8', borderRadius: '6px', fontSize: '0.75rem', outline: 'none', color: '#1a2340' }}
            />
            <Search size={14} color="#9aaccc" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>
          <FilterSelect label="Par Type" value={filters.party} options={PARTY_OPTIONS} onChange={(v) => handleFilter('party', v)} />
          <FilterSelect label="Par Statut" value={filters.isActive} options={STATUS_FILTER_OPTIONS} onChange={(v) => handleFilter('isActive', v)} />
        </div>

        {/* Erreur */}
        {error && (
          <div style={{ padding: '1rem', background: '#fef2f2', borderRadius: '8px', color: '#ef4444', fontSize: '0.8rem', marginBottom: '1rem' }}>
            {error}
            <button onClick={refetch} style={{ marginLeft: '1rem', fontWeight: '700', color: '#1a3a6b', background: 'none', border: 'none', cursor: 'pointer' }}>Réessayer</button>
          </div>
        )}

        {/* Table */}
        <ReferentielsTable
          items={items}
          isLoading={isLoading}
          onView={openDetail}
          onEdit={openEdit}
          onDelete={(id) => void deleteItem(id)}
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

      {/* Modals */}
      <ReferentielDetailModal
        item={detailOpen ? selectedItem : null}
        onClose={() => setDetailOpen(false)}
        onEdit={() => { setDetailOpen(false); setFormOpen(true); }}
      />

      <ReferentielsModal
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setSelectedItem(null); }}
        onSuccess={refetch}
        editItem={selectedItem}
      />
    </div>
  );
}
