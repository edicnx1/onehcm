'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhRubriquesDePaie } from '@/domains/shared/api/generated/sirh/admin-sirh-rubriques-de-paie/admin-sirh-rubriques-de-paie';
import {
  CLASSIFICATION_OPTIONS, INITIAL_RUBRIQUE_FORM, fromApiItem, toCreateRequest,
  type PayrollItem, type RubriqueFormData,
} from '../types/rubriques.types';

const api = getAdminSirhRubriquesDePaie(axiosInstance);

interface SelectOption { value: string; label: string; }

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editItem?: PayrollItem | null;
}

/* ── Composants de formulaire ────────────────────────────────────── */
function FInput({ label, value, onChange, type = 'text', disabled, required, hint }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; disabled?: boolean; required?: boolean; hint?: string;
}) {
  return (
    <div style={{ position: 'relative', marginBottom: '1rem' }}>
      <input type={type} value={value} disabled={disabled} required={required} placeholder=" "
        onChange={(e) => onChange(e.target.value)}
        style={{ display: 'block', width: '100%', padding: '1.1rem 0.875rem 0.4rem', fontSize: '0.82rem', color: '#1a2340', background: disabled ? '#f8fafc' : '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
        onFocus={(e) => (e.currentTarget.style.borderColor = '#1a3a6b')}
        onBlur={(e)  => (e.currentTarget.style.borderColor = '#e2e8f0')}
      />
      <label style={{ position: 'absolute', left: '0.875rem', top: '0.4rem', fontSize: '0.6rem', fontWeight: '700', color: '#9aaccc', pointerEvents: 'none', userSelect: 'none', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}{required && <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>}
      </label>
      {hint && <p style={{ fontSize: '0.62rem', color: '#9aaccc', margin: '0.2rem 0 0 0.2rem' }}>{hint}</p>}
    </div>
  );
}

function FSelect({ label, value, onChange, options, required }: {
  label: string; value: string; onChange: (v: string) => void;
  options: SelectOption[]; required?: boolean;
}) {
  return (
    <div style={{ position: 'relative', marginBottom: '1rem' }}>
      <select value={value} required={required} onChange={(e) => onChange(e.target.value)}
        style={{ display: 'block', width: '100%', padding: '1.1rem 2rem 0.4rem 0.875rem', fontSize: '0.82rem', color: value ? '#1a2340' : 'transparent', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', outline: 'none', appearance: 'none', cursor: 'pointer', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
        onFocus={(e) => (e.currentTarget.style.borderColor = '#1a3a6b')}
        onBlur={(e)  => (e.currentTarget.style.borderColor = '#e2e8f0')}
      >
        <option value="" />
        {options.map((o) => <option key={o.value} value={o.value} style={{ color: '#1a2340' }}>{o.label}</option>)}
      </select>
      <label style={{ position: 'absolute', left: '0.875rem', top: '0.4rem', fontSize: '0.6rem', fontWeight: '700', color: '#9aaccc', pointerEvents: 'none', userSelect: 'none', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}{required && <span style={{ color: '#ef4444', marginLeft: '2px' }}>*</span>}
      </label>
      <svg style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2"><path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
}

function FToggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: () => void; hint?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0', marginBottom: '0.25rem' }}>
      <div>
        <span style={{ fontSize: '0.82rem', color: '#374660', fontWeight: '500' }}>{label}</span>
        {hint && <p style={{ fontSize: '0.62rem', color: '#9aaccc', margin: '0.1rem 0 0' }}>{hint}</p>}
      </div>
      <button type="button" role="switch" aria-checked={checked} onClick={onChange}
        style={{ width: '36px', height: '20px', borderRadius: '10px', border: 'none', cursor: 'pointer', background: checked ? '#1a3a6b' : '#d1d5db', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
        <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#fff', position: 'absolute', top: '3px', left: checked ? '19px' : '3px', transition: 'left 0.2s', display: 'block' }} />
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: '0.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.25rem 0 0.75rem' }}>
        <span style={{ fontSize: '0.62rem', fontWeight: '800', color: '#9aaccc', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{title}</span>
        <div style={{ flex: 1, height: '1px', background: '#f1f5f9' }} />
      </div>
      {children}
    </div>
  );
}

/* ── Modal ───────────────────────────────────────────────────────── */
export function RubriqueModal({ isOpen, onClose, onSuccess, editItem }: Props) {
  const isEdit = !!editItem;
  const [form, setForm]         = useState<RubriqueFormData>(INITIAL_RUBRIQUE_FORM);
  const [submitting, setSubmit] = useState(false);
  const [classifs,   setClassifs]   = useState<SelectOption[]>([]);
  const [sections,   setSections]   = useState<SelectOption[]>([]);
  const [templates,  setTemplates]  = useState<SelectOption[]>([]);
  const fetched = useRef(false);

  /* Chargement des valeurs valides depuis les rubriques existantes ─────
     Les items déjà en base respectent les contraintes DB (classification,
     section, template…). On dédoublonne pour alimenter les selects.     */
  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    axiosInstance.get('/v1/payroll-items', { params: { limit: 1000 } })
      .then((res) => {
        const raw = res.data;
        type Row = { classification?: string; section?: string; template?: string };
        const list: Row[] = Array.isArray(raw) ? raw
          : Array.isArray((raw as { data?: Row[] }).data) ? (raw as { data: Row[] }).data
          : Array.isArray((raw as { items?: Row[] }).items) ? (raw as { items: Row[] }).items
          : [];
        const uniq = (arr: (string | undefined)[]) =>
          [...new Set(arr.filter((v): v is string => !!v?.trim()))].sort().map((v) => ({ value: v, label: v }));
        const c = uniq(list.map((i) => i.classification));
        setClassifs(c.length ? c : CLASSIFICATION_OPTIONS.filter(o => o.value !== ''));
        setSections(uniq(list.map((i) => i.section)));
        setTemplates(uniq(list.map((i) => i.template)));
      })
      .catch(() => { setClassifs(CLASSIFICATION_OPTIONS.filter(o => o.value !== '')); });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setForm(editItem ? fromApiItem(editItem) : INITIAL_RUBRIQUE_FORM);
  }, [isOpen, editItem]);

  const set = <K extends keyof RubriqueFormData>(k: K, v: RubriqueFormData[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmit(true);
    const tid = toast.loading(isEdit ? 'Mise à jour…' : 'Création…');
    try {
      const payload = toCreateRequest(form);
      if (isEdit && editItem) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { code: _c, ...update } = payload;
        await api.putV1PayrollItemsCode(editItem.code, update);
        toast.success('Rubrique mise à jour.', { id: tid });
      } else {
        await api.postV1PayrollItems(payload);
        toast.success('Rubrique créée.', { id: tid });
      }
      onSuccess();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const body = err.response?.data as { message?: string; errors?: unknown } | undefined;
        const detail = body?.message ?? (body?.errors && typeof body.errors === 'object'
          ? Object.entries(body.errors as Record<string, string[]>).map(([k, v]) => `${k}: ${v.join(', ')}`).join(' — ')
          : null) ?? 'Données invalides.';
        toast.error(String(detail), { id: tid });
        console.error('[RubriqueModal]', err.response?.status, JSON.stringify(body, null, 2));
      } else {
        toast.error('Erreur inattendue.', { id: tid });
      }
    } finally { setSubmit(false); }
  };

  if (!isOpen) return null;

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(2px)' }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: '18px', width: '100%', maxWidth: '720px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 32px 80px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1.5rem 1.75rem 1rem', borderBottom: '1px solid #f1f5f9', position: 'sticky', top: 0, background: '#fff', zIndex: 10 }}>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: '800', color: '#1a2340', margin: 0 }}>
              {isEdit ? 'Modifier la rubrique' : 'Nouvelle rubrique de paie'}
            </h2>
            <p style={{ fontSize: '0.72rem', color: '#9aaccc', margin: '0.2rem 0 0' }}>
              {isEdit ? `Code : ${editItem?.code}` : 'Renseignez les champs pour créer une nouvelle rubrique.'}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9aaccc', padding: '0.25rem' }}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '0.25rem 1.75rem 1.75rem' }}>

          {/* ── Identification ── */}
          <Section title="Identification">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 0.75rem' }}>
              <FInput label="Code" value={form.code} required disabled={isEdit} onChange={(v) => set('code', v)} />
              <FInput label="Libellé (FR)" value={form.labelFr} required onChange={(v) => set('labelFr', v)} />
              <FInput label="Libellé (EN)" value={form.labelEn} onChange={(v) => set('labelEn', v)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 0.75rem' }}>
              <FSelect label="Classification" value={form.classification} required options={classifs.length ? classifs : CLASSIFICATION_OPTIONS.filter(o => o.value !== '')} onChange={(v) => set('classification', v)} />
              <FSelect label="Section / Collège" value={form.section} options={sections} onChange={(v) => set('section', v)} />
              <FInput label="Catégorie collège" value={form.categorieCollege} onChange={(v) => set('categorieCollege', v)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '0 0.75rem' }}>
              <FInput label="Ordre d'affichage" value={form.displayOrder} type="number" onChange={(v) => set('displayOrder', v)} />
              <FInput label="Description" value={form.description} onChange={(v) => set('description', v)} />
            </div>
          </Section>

          {/* ── Règles de calcul ── */}
          <Section title="Règles de calcul">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 0.75rem' }}>
              <FSelect label="Template (règle métier interne)" value={form.template}
                options={templates.length > 0 ? templates : [{ value: form.template, label: form.template || '—' }]}
                onChange={(v) => set('template', v)} />
              <FInput label="Code formule" value={form.formulaCode} onChange={(v) => set('formulaCode', v)} />
              <FInput label="Règle de calcul" value={form.regleCalcul} onChange={(v) => set('regleCalcul', v)} />
              <FInput label="Base de calcul" value={form.baseCalcul} onChange={(v) => set('baseCalcul', v)} />
              <FInput label="Règle métier" value={form.regleMetier} onChange={(v) => set('regleMetier', v)} />
              <FInput label="Libellé règle métier" value={form.regleMetierLabel} onChange={(v) => set('regleMetierLabel', v)} />
            </div>
            <FInput label="Paramètres associés" value={form.parametresAssocies} onChange={(v) => set('parametresAssocies', v)} />
          </Section>

          {/* ── Paramètres financiers ── */}
          <Section title="Paramètres financiers">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0 0.75rem' }}>
              <FInput label="Taux (%)" value={form.taux} type="number" onChange={(v) => set('taux', v)} hint="Ex: 18.5" />
              <FInput label="Montant fixe" value={form.montantValeur} type="number" onChange={(v) => set('montantValeur', v)} />
              <FInput label="Plafond" value={form.plafond} type="number" onChange={(v) => set('plafond', v)} />
              <FInput label="Seuil" value={form.seuil} onChange={(v) => set('seuil', v)} />
            </div>
          </Section>

          {/* ── Paramètres légaux ── */}
          <Section title="Paramètres légaux & fiscal">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 2rem' }}>
              <div>
                <FToggle label="IRPP (Impôt sur le revenu)"   checked={form.isIrpp}   onChange={() => set('isIrpp', !form.isIrpp)} />
                <FToggle label="TCS (Taxe sur conventions)"   checked={form.isTcs}    onChange={() => set('isTcs', !form.isTcs)} />
              </div>
              <div>
                <FToggle label="CNSS (Cotisation nationale)"  checked={form.isCnss}   onChange={() => set('isCnss', !form.isCnss)} />
                <FToggle label="CNAMGS (Assurance maladie)"   checked={form.isCnamgs} onChange={() => set('isCnamgs', !form.isCnamgs)} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '0 0.75rem', marginTop: '0.5rem' }}>
              <FInput label="ID référence légale" value={form.referenceLegaleId} type="number" onChange={(v) => set('referenceLegaleId', v)} />
              <FInput label="Codes légaux (séparés par virgule)" value={form.legacyCodes} onChange={(v) => set('legacyCodes', v)} hint="Ex: CGA_MNT_CNSS, CGA_RTE_CNSS" />
            </div>
          </Section>

          {/* ── Options bulletin ── */}
          <Section title="Options">
            <FToggle label="Imprimer sur le bulletin de paie" checked={form.printOnPayslip} onChange={() => set('printOnPayslip', !form.printOnPayslip)} />
          </Section>

          {/* ── Boutons ── */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '1.25rem', marginTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
            <button type="button" onClick={onClose} disabled={submitting}
              style={{ padding: '0.65rem 1.5rem', fontSize: '0.82rem', fontWeight: '600', background: '#f1f5f9', border: 'none', borderRadius: '8px', color: '#374660', cursor: 'pointer' }}>
              Annuler
            </button>
            <button type="submit" disabled={submitting}
              style={{ padding: '0.65rem 1.75rem', fontSize: '0.82rem', fontWeight: '700', background: '#1a3a6b', border: 'none', borderRadius: '8px', color: '#fff', cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}>
              {submitting ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer la rubrique'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
