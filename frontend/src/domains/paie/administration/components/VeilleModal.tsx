'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { FloatingInput, FloatingSelect } from '@/components/shared/FloatingInput';
import { INITIAL_VEILLE_FORM, type LegalDoc, type VeilleFormData } from '../types/veille.types';

interface VeilleModalProps {
  isOpen: boolean;
  mode: 'import' | 'edit';
  editDoc?: LegalDoc | null;
  onClose: () => void;
  onSubmit: (form: VeilleFormData) => Promise<boolean>;
}

function Field({ label, id, value, onChange, required, type, hint }: {
  label: string; id: keyof Omit<VeilleFormData, 'file'>; value: string;
  onChange: (k: keyof Omit<VeilleFormData, 'file'>, v: string) => void;
  required?: boolean; type?: string; hint?: string;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
      <FloatingInput label={label} value={value} required={required} type={type} onChange={(v) => onChange(id, v)} />
      {hint && <p style={{ fontSize: '0.68rem', color: '#9aaccc', marginTop: '-0.25rem', marginBottom: '0.5rem' }}>{hint}</p>}
    </div>
  );
}

function SelectField({ label, id, value, onChange, options, required }: {
  label: string; id: keyof Omit<VeilleFormData, 'file'>; value: string;
  onChange: (k: keyof Omit<VeilleFormData, 'file'>, v: string) => void;
  options: string[]; required?: boolean;
}) {
  const opts = options.map((o) => ({ value: o, label: o }));
  return <FloatingSelect label={label} value={value} required={required} options={opts} onChange={(v) => onChange(id, v)} />;
}

function DropZone({ file, onChange }: { file: File | null; onChange: (f: File | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) onChange(f);
  }, [onChange]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      style={{ border: `2px dashed ${dragging ? '#1a3a6b' : '#d0d7e8'}`, borderRadius: '10px', padding: '2rem 1rem', textAlign: 'center', cursor: 'pointer', background: dragging ? '#f0f4ff' : '#fafbfc', transition: 'all 0.15s' }}
    >
      <input ref={inputRef} type="file" accept=".pdf,.docx" style={{ display: 'none' }} onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      <Upload size={28} color="#9aaccc" style={{ margin: '0 auto 0.5rem' }} />
      {file ? (
        <p style={{ fontSize: '0.8rem', color: '#1a3a6b', fontWeight: '600', margin: 0 }}>{file.name}</p>
      ) : (
        <>
          <p style={{ fontSize: '0.82rem', color: '#374660', margin: '0 0 0.25rem' }}>
            Glissez votre fichier ici ou <span style={{ color: '#1a3a6b', fontWeight: '600' }}>parcourez</span>
          </p>
          <p style={{ fontSize: '0.72rem', color: '#9aaccc', margin: 0 }}>PDF · DOCX · 20 MO max</p>
        </>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: '0.65rem', fontWeight: '700', color: '#9aaccc', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '1.5rem 0 0.75rem' }}>
      {children}
    </p>
  );
}

export function VeilleModal({ isOpen, mode, editDoc, onClose, onSubmit }: VeilleModalProps) {
  const [form, setForm] = useState<VeilleFormData>(INITIAL_VEILLE_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editDoc) {
        setForm({
          titre:             editDoc.titre ?? '',
          referenceCode:     editDoc.referenceCode ?? '',
          typeDocument:      editDoc.type ?? '',
          organismeEmetteur: editDoc.organisme ?? '',
          datePublication:   editDoc.datePublication ?? '',
          dateVigueur:       editDoc.dateEntreeVigueur ?? '',
          dateExpiration:    editDoc.dateExpiration ?? '',
          idRemplace:        '',
          noteObservation:   editDoc.note ?? '',
          file: null,
        });
      } else {
        setForm(INITIAL_VEILLE_FORM);
      }
    }
  }, [editDoc, isOpen]);

  const handleChange = (key: keyof Omit<VeilleFormData, 'file'>, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const ok = await onSubmit(form);
    setIsSubmitting(false);
    if (ok) onClose();
  };

  if (!isOpen) return null;

  const isImport = mode === 'import';

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1.5rem 2rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: '700', color: '#1a2340', margin: 0 }}>
              {isImport ? 'Importer un document de veille' : 'Modifier un document de veille'}
            </h2>
            <p style={{ fontSize: '0.72rem', color: '#9aaccc', margin: '0.2rem 0 0' }}>PDF, DOCX — 20 Mo max</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9aaccc', padding: '0.25rem' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '0.5rem 2rem 2rem' }}>
          {/* Zone de dépôt */}
          <div style={{ marginTop: '1rem' }}>
            <p style={{ fontSize: '0.65rem', fontWeight: '700', color: '#9aaccc', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Document</p>
            <DropZone file={form.file} onChange={(f) => setForm((prev) => ({ ...prev, file: f }))} />
          </div>

          {/* Identification */}
          <SectionTitle>Identification du document</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Field label="Intitulé du document" id="titre" value={form.titre} onChange={handleChange} required />
            <Field label="Référence officielle" id="referenceCode" value={form.referenceCode} onChange={handleChange} required />
            <SelectField label="Type de document" id="typeDocument" value={form.typeDocument} onChange={handleChange} required
              options={['Barème', 'Loi / Décret', 'Convention collective', 'Circulaire', 'Arrêté']} />
            <SelectField label="Organisme émetteur" id="organismeEmetteur" value={form.organismeEmetteur} onChange={handleChange} required
              options={['CNSS Gabon', 'CNAMGS', 'DGI - Direction Générale des Impôts', 'Ministère du Travail', 'SEEG - Convention collective', 'Journal Officiel']} />
          </div>

          {/* Validité */}
          <SectionTitle>Validité et applicabilité</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Field label="Date de publication" id="datePublication" value={form.datePublication} onChange={handleChange} required type="date" />
            <Field label="Date d'entrée en vigueur" id="dateVigueur" value={form.dateVigueur} onChange={handleChange} required type="date" hint="Peut différer de la date de publication" />
            <Field label="Date d'expiration" id="dateExpiration" value={form.dateExpiration} onChange={handleChange} type="date" hint="Laisser vide si durée indéterminée" />
            <Field label="ID document remplacé" id="idRemplace" value={form.idRemplace} onChange={handleChange} type="number" hint="Laisser vide si premier document" />
          </div>

          {/* Note */}
          <div style={{ marginTop: '0.75rem' }}>
            <label style={{ fontSize: '0.75rem', color: '#374660', fontWeight: '500', display: 'block', marginBottom: '0.3rem' }}>Note / Observation</label>
            <textarea
              value={form.noteObservation}
              onChange={(e) => setForm((p) => ({ ...p, noteObservation: e.target.value }))}
              rows={3}
              style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.82rem', color: '#1a2340', outline: 'none', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box' }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #f1f5f9' }}>
            <button type="button" onClick={onClose} disabled={isSubmitting}
              style={{ padding: '0.65rem 1.75rem', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: '600', color: '#374660', cursor: 'pointer' }}>
              Annuler
            </button>
            <button type="submit" disabled={isSubmitting}
              style={{ padding: '0.65rem 2rem', background: '#1a3a6b', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: '700', color: '#fff', cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}>
              {isSubmitting ? 'Enregistrement…' : isImport ? 'Enregistrer' : 'Mettre à jour'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
