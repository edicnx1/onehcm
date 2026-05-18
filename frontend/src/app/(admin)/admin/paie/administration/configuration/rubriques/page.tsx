'use client';

import { useState } from 'react';
import { Download, MoreVertical, Plus, Search } from 'lucide-react';

import { RubriquesTable } from '@/domains/paie/administration/components/RubriquesTable';
import { RubriqueModal } from '@/domains/paie/administration/components/RubriqueModal';
import { RubriqueDetailModal } from '@/domains/paie/administration/components/RubriqueDetailModal';
import { useRubriques } from '@/domains/paie/administration/hooks/useRubriques';
import {
  CLASSIFICATION_OPTIONS,
  DEFAULT_COLUMNS,
  STATUS_OPTIONS,
  type ColumnDef,
  type PayrollItem,
} from '@/domains/paie/administration/types/rubriques.types';

/* ── Sélect filtre compact ─────────────────────────────────────── */
function FilterSelect({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
      <label style={{ fontSize: '0.65rem', fontWeight: '600', color: '#1a2340' }}>{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          padding: '0.45rem 2rem 0.45rem 0.75rem', border: '1px solid #d0d7e8',
          borderRadius: '6px', fontSize: '0.75rem', color: '#374660',
          outline: 'none', background: '#fff', cursor: 'pointer', minWidth: '110px',
        }}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

/* ── Bouton de pagination ──────────────────────────────────────── */
function PageBtn({ n, active, onClick }: { n: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '28px', height: '28px', border: 'none', cursor: 'pointer',
        background: active ? '#1a3a6b' : '#f1f5f9',
        color: active ? '#fff' : '#374660',
        borderRadius: '50%', fontSize: '0.75rem', fontWeight: '600',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {n}
    </button>
  );
}

/* ── Page principale ───────────────────────────────────────────── */
export default function RubriquesPaiePage() {
  const {
    items, isLoading, error, pagination, filters,
    goToPage, handleSearch, handleFilter,
    toggleStatus, exportXML, refetch,
  } = useRubriques();

  const [columns, setColumns]     = useState<ColumnDef[]>(DEFAULT_COLUMNS);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem]   = useState<PayrollItem | null>(null);
  const [viewItem, setViewItem]   = useState<PayrollItem | null>(null);
  const [menuOpen, setMenuOpen]   = useState(false);
  const [colPickerOpen, setColPickerOpen] = useState(false);

  const handleView = (item: PayrollItem) => setViewItem(item);

  const handleEdit = (item: PayrollItem) => {
    setEditItem(item);
    setModalOpen(true);
  };

  const handleAddNew = () => {
    setEditItem(null);
    setModalOpen(true);
    setMenuOpen(false);
  };

  const toggleColumn = (key: string) => {
    setColumns((prev) =>
      prev.map((c) => c.key === key ? { ...c, visible: !c.visible } : c)
    );
  };

  const navCols = (dir: number) => {
    const cur = pagination.page;
    const next = cur + dir;
    if (next >= 1 && next <= pagination.totalPages) goToPage(next);
  };

  return (
    <div className="db-page">
      {/* ── Card principale ─────────────────────────────────────── */}
      <div style={{ background: '#fff', borderRadius: '10px', padding: '1.5rem', border: '1px solid #e8edf5' }}>

        {/* Titre */}
        <h1 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1a2340', margin: '0 0 0.2rem' }}>
          Rubriques paie
        </h1>
        <p style={{ fontSize: '0.75rem', color: '#6b7a99', margin: '0 0 1.75rem' }}>
          Définir et organiser les lignes qui composent les bulletins de paie.
        </p>

        {/* Barre de filtres + Export */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>

          {/* Recherche */}
          <div style={{ position: 'relative', minWidth: '260px', flex: 1, maxWidth: '380px' }}>
            <input
              type="text"
              placeholder="Chercher une règle..."
              value={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%', padding: '0.5rem 1rem 0.5rem 2.5rem',
                border: '1px solid #d0d7e8', borderRadius: '6px',
                fontSize: '0.75rem', outline: 'none', color: '#1a2340',
              }}
            />
            <Search size={14} color="#9aaccc" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>

          {/* Filtres */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <FilterSelect
              label="Par Type"
              value={filters.classification}
              options={CLASSIFICATION_OPTIONS}
              onChange={(v) => handleFilter('classification', v)}
            />
            <FilterSelect
              label="Par Statut"
              value={filters.isActive}
              options={STATUS_OPTIONS}
              onChange={(v) => handleFilter('isActive', v)}
            />
          </div>

          {/* Export */}
          <button
            onClick={() => void exportXML()}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.5rem 1rem', background: '#1a3a6b', color: '#fff',
              border: 'none', borderRadius: '6px', fontSize: '0.75rem',
              fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap',
            }}
          >
            <Download size={13} />
            Exporter
          </button>
        </div>

        {/* Erreur */}
        {error && (
          <div style={{ padding: '1rem', background: '#fef2f2', borderRadius: '8px', color: '#ef4444', fontSize: '0.8rem', marginBottom: '1rem' }}>
            {error}
            <button onClick={refetch} style={{ marginLeft: '1rem', fontWeight: '700', color: '#1a3a6b', background: 'none', border: 'none', cursor: 'pointer' }}>
              Réessayer
            </button>
          </div>
        )}

        {/* Menu 3-points + Table */}
        <div style={{ position: 'relative' }}>
          {/* Bouton ⋮ */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', borderRadius: '4px' }}
                aria-label="Options"
              >
                <MoreVertical size={18} color="#6b7a99" />
              </button>

              {menuOpen && (
                <div
                  style={{
                    position: 'absolute', right: 0, top: '100%', zIndex: 50,
                    background: '#fff', borderRadius: '8px', border: '1px solid #e8edf5',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.12)', minWidth: '180px', overflow: 'hidden',
                  }}
                >
                  <button
                    onClick={() => { setColPickerOpen((v) => !v); setMenuOpen(false); }}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#374660', textAlign: 'left' }}
                  >
                    <Plus size={13} /> Ajouter une colonne
                  </button>
                  <button
                    onClick={handleAddNew}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.65rem 1rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#374660', textAlign: 'left' }}
                  >
                    <Plus size={13} /> Ajouter une ligne
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Panneau de sélection de colonnes */}
          {colPickerOpen && (
            <div style={{
              position: 'absolute', right: 0, top: '2.5rem', zIndex: 50,
              background: '#fff', borderRadius: '8px', border: '1px solid #e8edf5',
              boxShadow: '0 4px 20px rgba(0,0,0,0.12)', padding: '1rem', minWidth: '220px',
            }}>
              <p style={{ fontSize: '0.7rem', fontWeight: '700', color: '#1a2340', margin: '0 0 0.75rem' }}>
                Colonnes visibles
              </p>
              {columns.filter((c) => c.key !== 'action').map((col) => (
                <label key={col.key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={col.visible}
                    onChange={() => toggleColumn(col.key)}
                    style={{ accentColor: '#1a3a6b' }}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#374660' }}>{col.label}</span>
                </label>
              ))}
              <button
                onClick={() => setColPickerOpen(false)}
                style={{ marginTop: '0.5rem', width: '100%', padding: '0.4rem', background: '#1a3a6b', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', cursor: 'pointer' }}
              >
                Fermer
              </button>
            </div>
          )}

          {/* Table */}
          <RubriquesTable
            items={items}
            columns={columns}
            isLoading={isLoading}
            onView={handleView}
            onEdit={handleEdit}
            onToggleStatus={(item) => void toggleStatus(item)}
          />
        </div>

        {/* Pagination */}
        {!isLoading && pagination.totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.35rem', marginTop: '1.5rem' }}>
            <button
              onClick={() => navCols(-1)}
              disabled={pagination.page === 1}
              style={{ border: 'none', background: 'none', cursor: pagination.page === 1 ? 'default' : 'pointer', color: pagination.page === 1 ? '#cbd5e1' : '#6b7a99', fontSize: '1rem', padding: '0 0.25rem' }}
            >
              ←
            </button>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((n) => (
              <PageBtn key={n} n={n} active={n === pagination.page} onClick={() => goToPage(n)} />
            ))}
            <button
              onClick={() => navCols(1)}
              disabled={pagination.page === pagination.totalPages}
              style={{ border: 'none', background: 'none', cursor: pagination.page === pagination.totalPages ? 'default' : 'pointer', color: pagination.page === pagination.totalPages ? '#cbd5e1' : '#6b7a99', fontSize: '1rem', padding: '0 0.25rem' }}
            >
              →
            </button>
          </div>
        )}
      </div>

      {/* ── Modal ──────────────────────────────────────────────── */}
      <RubriqueModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditItem(null); }}
        onSuccess={refetch}
        editItem={editItem}
      />

      <RubriqueDetailModal
        item={viewItem}
        onClose={() => setViewItem(null)}
      />

      {/* Fermer les menus en cliquant ailleurs */}
      {(menuOpen || colPickerOpen) && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 40 }}
          onClick={() => { setMenuOpen(false); setColPickerOpen(false); }}
        />
      )}
    </div>
  );
}
