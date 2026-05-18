'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Dialog as RadixDialog } from 'radix-ui';
import { Camera, CheckCircle2, RefreshCw, User, X } from 'lucide-react';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getCorrespondantRhModuleRh } from '@/domains/shared/api/generated/core-rh/correspondant-rh-module-rh/correspondant-rh-module-rh';
import type { CreateRhEmployeeRequest } from '@/domains/shared/api/generated/core-rh/model';
import { useRhReferentiels } from '../hooks/useRhReferentiels';
import type { RhEmployeeDetail } from '../types/approbation.types';

const rhApi = getCorrespondantRhModuleRh(axiosInstance);

/* ── Props ────────────────────────────────────────────────────────── */

interface CreerEmployeModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  mode?: 'create' | 'edit';
  employeeId?: number;
}

/* ── Mapping API → FormState (mode édition) ───────────────────────── */

function employeeToForm(emp: RhEmployeeDetail): FormState {
  return {
    nom:                    emp.nom ?? '',
    prenom:                 emp.prenom ?? '',
    date_naissance:         emp.date_naissance ?? '',
    lieu_naissance:         emp.lieu_naissance ?? '',
    nationalite:            emp.nationalite ?? '',
    genre:                  emp.genre ?? '',
    situation_matrimoniale: emp.situation_matrimoniale ?? '',
    nb_enfants:             emp.nb_enfants != null ? String(emp.nb_enfants) : '',
    photo_profile_url:      emp.photo_profile_url ?? '',
    adresse:                emp.adresse ?? '',
    ville:                  emp.ville ?? '',
    telephone:              emp.telephone ?? '',
    telephone_fixe:         emp.telephone_fixe ?? '',
    email_personnel:        emp.email_personnel ?? '',
    contact_urgence:        emp.contact_urgence ?? '',
    poste:                  emp.poste ?? '',
    agence_id:              emp.agence_id != null ? String(emp.agence_id) : '',
    categorie_id:           emp.categorie_id != null ? String(emp.categorie_id) : '',
    direction_id:           emp.direction_id != null ? String(emp.direction_id) : '',
    manager_id:             emp.manager_id != null ? String(emp.manager_id) : '',
    date_embauche:          emp.date_embauche ?? '',
    type_contrat:           emp.type_contrat ?? '',
    salaire_base:           emp.salaire_base != null ? String(emp.salaire_base) : '',
    echelon:                emp.echelon != null ? String(emp.echelon) : '',
    numero_cnss:            emp.numero_cnss ?? '',
    numero_cnss_employeur:  emp.numero_cnss_employeur ?? '',
    numero_ifu:             emp.numero_ifu ?? '',
    numero_cnamgs:          emp.numero_cnamgs ?? '',
    mode_paiement:          emp.mode_paiement ?? '',
    banque:                 emp.banque ?? '',
    rib:                    emp.rib ?? '',
    iban:                   emp.iban ?? '',
  };
}

/* ── État du formulaire ───────────────────────────────────────────── */

type FormState = {
  /* Tab 1 – Informations personnelles */
  nom: string;
  prenom: string;
  date_naissance: string;
  lieu_naissance: string;
  nationalite: string;
  genre: string;
  situation_matrimoniale: string;
  nb_enfants: string;
  photo_profile_url: string;
  /* Tab 2 – Coordonnées */
  adresse: string;
  ville: string;
  telephone: string;
  telephone_fixe: string;
  email_personnel: string;
  contact_urgence: string;
  /* Tab 3 – Informations professionnelles */
  poste: string;
  agence_id: string;
  categorie_id: string;
  direction_id: string;
  manager_id: string;
  date_embauche: string;
  type_contrat: string;
  /* Tab 4 – Paie & administratives */
  salaire_base: string;
  echelon: string;
  numero_cnss: string;
  numero_cnss_employeur: string;
  numero_ifu: string;
  numero_cnamgs: string;
  mode_paiement: string;
  /* Tab 5 – Bancaires */
  banque: string;
  rib: string;
  iban: string;
};

const INITIAL: FormState = {
  nom: '', prenom: '', date_naissance: '', lieu_naissance: '',
  nationalite: '', genre: '', situation_matrimoniale: '', nb_enfants: '', photo_profile_url: '',
  adresse: '', ville: '', telephone: '', telephone_fixe: '',
  email_personnel: '', contact_urgence: '',
  poste: '', agence_id: '', categorie_id: '', direction_id: '',
  manager_id: '', date_embauche: '', type_contrat: '',
  salaire_base: '', echelon: '', numero_cnss: '', numero_cnss_employeur: '',
  numero_ifu: '', numero_cnamgs: '', mode_paiement: '',
  banque: '', rib: '', iban: '',
};

/* ── Champs par onglet ────────────────────────────────────────────── */

const REQUIRED_BY_TAB: Record<number, (keyof FormState)[]> = {
  0: ['nom', 'nationalite', 'genre', 'situation_matrimoniale'],
  1: ['telephone', 'email_personnel', 'adresse', 'ville'],
  2: ['poste', 'agence_id', 'categorie_id', 'direction_id', 'manager_id', 'date_embauche', 'type_contrat'],
  3: ['salaire_base', 'echelon', 'mode_paiement', 'numero_cnss_employeur'],
  4: [],
};

const ALL_FIELDS_BY_TAB: Record<number, (keyof FormState)[]> = {
  0: ['nom', 'prenom', 'date_naissance', 'lieu_naissance', 'nationalite', 'genre', 'situation_matrimoniale', 'nb_enfants', 'photo_profile_url'],
  1: ['telephone', 'telephone_fixe', 'email_personnel', 'contact_urgence', 'adresse', 'ville'],
  2: ['poste', 'type_contrat', 'date_embauche', 'manager_id', 'agence_id', 'categorie_id', 'direction_id'],
  3: ['salaire_base', 'echelon', 'mode_paiement', 'numero_cnss_employeur', 'numero_cnss', 'numero_ifu', 'numero_cnamgs'],
  4: ['banque', 'rib', 'iban'],
};

const ALL_REQUIRED = Object.values(REQUIRED_BY_TAB).flat();

/* ── Onglets ──────────────────────────────────────────────────────── */

const TABS = [
  { id: 0, label: 'Informations\npersonnelles',     short: '1' },
  { id: 1, label: 'Coordonnées',                    short: '2' },
  { id: 2, label: 'Informations\nprofessionnelles', short: '3' },
  { id: 3, label: 'Paie &\nadministratives',        short: '4' },
  { id: 4, label: 'Informations\nbancaires',        short: '5' },
];

/* ── Select stylisé (identique à AppSelect) ──────────────────────── */

const SELECT_ITEM_CLS =
  'focus:bg-slate-100 focus:text-slate-900 data-[state=checked]:text-[#173F7A] data-[state=checked]:font-semibold text-[0.82rem]';

function FormSelect({
  value,
  onChange,
  options,
  placeholder = '— Sélectionner —',
  disabled,
  loading,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const hasOptions = options.length > 0;

  const effectivePlaceholder = loading
    ? 'Chargement...'
    : hasOptions
      ? placeholder
      : 'Aucune donnée disponible';

  return (
    <Select
      value={value}
      onValueChange={onChange}
      onOpenChange={setOpen}
      disabled={disabled || loading || !hasOptions}
    >
      <SelectTrigger
        className={[
          'h-9 w-full border-[#e2e8f0] bg-white text-[#1a2340] text-[0.85rem] font-semibold rounded-md px-3',
          '[&_svg:last-child]:transition-transform [&_svg:last-child]:duration-200',
          !open ? '[&_svg:last-child]:-rotate-90' : '',
        ].join(' ')}
        style={{ minHeight: '36px' }}
      >
        <SelectValue placeholder={effectivePlaceholder} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        className="bg-white border border-[#e8edf5] shadow-lg rounded-md z-[9999] w-[--radix-select-trigger-width] min-w-0 max-h-[190px] overflow-y-auto"
      >
        {options.map((opt, i) => (
          <SelectItem key={`${opt.value}-${i}`} value={opt.value} className={SELECT_ITEM_CLS}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* ── Styles réutilisables ─────────────────────────────────────────── */

const inputBase: React.CSSProperties = {
  width: '100%',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  padding: '0.55rem 0.75rem',
  fontSize: '0.85rem',
  color: '#1a2340',
  background: '#fff',
  outline: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s',
};

const grid2: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '0.9rem',
};

/* ── Sous-composants ─────────────────────────────────────────────── */

function Field({
  label,
  required,
  filled,
  children,
}: {
  label: string;
  required?: boolean;
  filled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        style={{
          fontSize: '0.75rem',
          fontWeight: '600',
          color: '#6b7a99',
          marginBottom: '0.3rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.3rem',
        }}
      >
        {label}
        {required && <span style={{ color: '#ef4444' }}>*</span>}
        {required && filled && (
          <CheckCircle2 size={12} color="#22c55e" style={{ marginLeft: 'auto' }} />
        )}
      </label>
      {children}
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: '0.9rem',
        fontWeight: '700',
        color: '#1a2340',
        margin: '0 0 1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid #f1f5f9',
      }}
    >
      {children}
    </p>
  );
}

function TabButton({
  tab,
  active,
  complete,
  hasError,
  onClick,
}: {
  tab: { id: number; label: string; short: string };
  active: boolean;
  complete: boolean;
  hasError: boolean;
  onClick: () => void;
}) {
  const bg     = active ? '#1a3a6b' : complete ? '#f0fdf4' : hasError ? '#fff7ed' : '#f8fafc';
  const border = active
    ? '2px solid #1a3a6b'
    : complete
      ? '1px solid #86efac'
      : hasError
        ? '1px solid #fed7aa'
        : '1px solid #e2e8f0';
  const color  = active ? '#fff' : complete ? '#166534' : hasError ? '#9a3412' : '#6b7a99';
  const dotBg  = active ? 'rgba(255,255,255,0.25)' : complete ? '#22c55e' : hasError ? '#f97316' : '#e2e8f0';
  const dotCol = active ? '#fff' : complete ? '#fff' : hasError ? '#fff' : '#374660';

  return (
    <button
      onClick={onClick}
      style={{
        padding: '0.5rem 0.6rem',
        border,
        borderRadius: '8px',
        background: bg,
        color,
        fontWeight: active ? '700' : '500',
        fontSize: '0.72rem',
        cursor: 'pointer',
        fontFamily: 'inherit',
        textAlign: 'left',
        lineHeight: '1.3',
        whiteSpace: 'pre-line',
        transition: 'all 0.15s',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.3rem',
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: dotBg,
          color: dotCol,
          fontSize: '0.65rem',
          fontWeight: '700',
          flexShrink: 0,
          marginTop: '1px',
        }}
      >
        {complete && !active ? '✓' : tab.short}
      </span>
      <span>{tab.label}</span>
    </button>
  );
}

/* ── Composant principal ─────────────────────────────────────────── */

export default function CreerEmployeModal({ open, onClose, onSuccess, mode = 'create', employeeId }: CreerEmployeModalProps) {
  const isEdit = mode === 'edit';
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab]       = useState(0);
  const [form, setForm]                 = useState<FormState>(INITIAL);
  const [isPending, setIsPending]       = useState(false);
  const [isFetching, setIsFetching]     = useState(false);
  const [submitError, setSubmitError]   = useState<string | null>(null);
  const [isSuccess, setIsSuccess]       = useState(false);
  const [createdName, setCreatedName]   = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const fileInputRef                    = useRef<HTMLInputElement>(null);

  const {
    isLoading: refsLoading,
    optPostes, optCategories, optAgences, optDirections, optManagers,
    optContrats, optModesPaiement, optGenres, optNationalites, optSituations,
    optBanques, optEchelons,
  } = useRhReferentiels(open);

  useEffect(() => {
    if (!open) return;
    setActiveTab(0);
    setSubmitError(null);
    setIsSuccess(false);
    setCreatedName('');
    setPhotoPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (isEdit && employeeId) {
      setIsFetching(true);
      rhApi.getV1RhEmployeesId(employeeId)
        .then((res) => {
          const emp = (res as unknown as { data: RhEmployeeDetail }).data;
          setForm(employeeToForm(emp));
          if (emp.photo_profile_url) setPhotoPreview(emp.photo_profile_url);
        })
        .catch(() => {
          toast.error('Impossible de charger les données de l\'employé.');
          setForm(INITIAL);
        })
        .finally(() => setIsFetching(false));
    } else {
      setForm(INITIAL);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (field: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const setVal = (field: keyof FormState) => (val: string) =>
    setForm((prev) => ({ ...prev, [field]: val }));

  /* ── Sélection photo de profil ──────────────────────────────── */

  const MAX_PHOTO_PX = 256;

  const handlePhotoChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('La photo ne doit pas dépasser 5 Mo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const ratio = Math.min(MAX_PHOTO_PX / img.width, MAX_PHOTO_PX / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width  = Math.round(img.width  * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const base64 = canvas.toDataURL('image/jpeg', 0.85);
        setPhotoPreview(base64);
        setForm((prev) => ({ ...prev, photo_profile_url: base64 }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, []);

  const removePhoto = useCallback(() => {
    setPhotoPreview('');
    setForm((prev) => ({ ...prev, photo_profile_url: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  /* ── Validation ──────────────────────────────────────────────── */

  const filled = useMemo(() => {
    const result = {} as Record<keyof FormState, boolean>;
    for (const key of Object.keys(INITIAL) as (keyof FormState)[]) {
      result[key] = form[key].trim() !== '';
    }
    return result;
  }, [form]);

  const tabStatus = useMemo(() => {
    return TABS.map((tab) => {
      const required  = REQUIRED_BY_TAB[tab.id] ?? [];
      const allFields = ALL_FIELDS_BY_TAB[tab.id] ?? [];

      if (required.length === 0) {
        return { complete: allFields.some((f) => filled[f]), hasError: false };
      }

      const allFilled  = required.every((f) => filled[f]);
      const someFilled = required.some((f) => filled[f]);
      return { complete: allFilled, hasError: !allFilled && someFilled };
    });
  }, [filled]);

  const canSubmit = useMemo(
    () => ALL_REQUIRED.every((f) => filled[f]),
    [filled],
  );

  /* ── Soumission ─────────────────────────────────────────────── */

  async function handleSubmit() {
    if (!canSubmit || isPending) return;
    setSubmitError(null);

    const payload: CreateRhEmployeeRequest = {
      /* ── Champs obligatoires ─────────────────────────────────── */
      nom:                    form.nom.trim(),
      genre:                  form.genre,
      nationalite:            form.nationalite,
      situation_matrimoniale: form.situation_matrimoniale,
      telephone:              form.telephone.trim(),
      email_personnel:        form.email_personnel.trim(),
      adresse:                form.adresse.trim(),
      ville:                  form.ville.trim(),
      poste:                  form.poste,
      agence_id:              parseInt(form.agence_id, 10),
      categorie_id:           parseInt(form.categorie_id, 10),
      direction_id:           parseInt(form.direction_id, 10),
      manager_id:             parseInt(form.manager_id, 10),
      date_embauche:          form.date_embauche,
      type_contrat:           form.type_contrat,
      salaire_base:           parseFloat(form.salaire_base),
      echelon:                parseInt(form.echelon, 10),
      mode_paiement:          form.mode_paiement,
      numero_cnss_employeur:  form.numero_cnss_employeur.trim(),

      /* ── Champs optionnels — omis si vides ───────────────────── */
      prenom:          form.prenom.trim()          || undefined,
      date_naissance:  form.date_naissance         || undefined,
      lieu_naissance:  form.lieu_naissance.trim()  || undefined,
      nb_enfants:      form.nb_enfants !== ''      ? parseInt(form.nb_enfants, 10) : undefined,
      telephone_fixe:  form.telephone_fixe.trim()  || undefined,
      contact_urgence: form.contact_urgence.trim() || undefined,
      numero_cnss:     form.numero_cnss.trim()     || undefined,
      numero_ifu:      form.numero_ifu.trim()      || undefined,
      numero_cnamgs:   form.numero_cnamgs.trim()   || undefined,
      banque:            form.banque.trim()             || undefined,
      rib:               form.rib.trim()               || undefined,
      iban:              form.iban.trim()               || undefined,
      photo_profile_url: form.photo_profile_url.trim() || undefined,
    };

    setIsPending(true);
    try {
      if (isEdit && employeeId) {
        await rhApi.putV1RhEmployeesId(employeeId, payload);
        await queryClient.invalidateQueries({ queryKey: ['correspondant-rh', 'employees'] });
        await queryClient.invalidateQueries({ queryKey: ['rh-employee-detail', employeeId] });
        const fullName = [payload.prenom, payload.nom].filter(Boolean).join(' ');
        setCreatedName(fullName);
        setIsSuccess(true);
        onSuccess();
      } else {
        await rhApi.postV1RhEmployees(payload);
        await queryClient.invalidateQueries({ queryKey: ['correspondant-rh', 'employees'] });
        const fullName = [payload.prenom, payload.nom].filter(Boolean).join(' ');
        setCreatedName(fullName);
        setIsSuccess(true);
        onSuccess();
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: unknown } };
        console.error('Erreur API :', axiosErr.response?.status, axiosErr.response?.data);
      }
      const action = isEdit ? 'la modification' : 'la création';
      setSubmitError(`Une erreur est survenue lors de ${action}. Veuillez réessayer.`);
      toast.error(`Erreur lors de ${action}.`);
    } finally {
      setIsPending(false);
    }
  }

  /* ── Rendu des onglets ──────────────────────────────────────── */

  function renderTab() {
    const inp = (override?: React.CSSProperties): React.CSSProperties => ({
      ...inputBase,
      ...override,
    });

    switch (activeTab) {

      /* ─── Tab 1 : Informations personnelles ─────────────────── */
      case 0:
        return (
          <>
            <SectionHeading>Informations personnelles</SectionHeading>
            <div style={grid2}>
              <Field label="Nom de famille" required filled={filled.nom}>
                <input style={inp()} value={form.nom} onChange={set('nom')}
                  placeholder="Ex : DUPONT" disabled={isPending} />
              </Field>
              <Field label="Prénom(s)" filled={filled.prenom}>
                <input style={inp()} value={form.prenom} onChange={set('prenom')}
                  placeholder="Ex : Jean-Pierre" disabled={isPending} />
              </Field>
              <Field label="Date de naissance" filled={filled.date_naissance}>
                <input type="date" style={inp()} value={form.date_naissance}
                  onChange={set('date_naissance')} disabled={isPending} />
              </Field>
              <Field label="Lieu de naissance" filled={filled.lieu_naissance}>
                <input style={inp()} value={form.lieu_naissance} onChange={set('lieu_naissance')}
                  placeholder="Ex : LIBREVILLE" disabled={isPending} />
              </Field>
              <Field label="Nationalité" required filled={filled.nationalite}>
                <FormSelect
                  value={form.nationalite}
                  onChange={setVal('nationalite')}
                  options={optNationalites}
                  disabled={isPending}
                />
              </Field>
              <Field label="Genre" required filled={filled.genre}>
                <FormSelect
                  value={form.genre}
                  onChange={setVal('genre')}
                  options={optGenres}
                  disabled={isPending}
                />
              </Field>
              <Field label="Situation matrimoniale" required filled={filled.situation_matrimoniale}>
                <FormSelect
                  value={form.situation_matrimoniale}
                  onChange={setVal('situation_matrimoniale')}
                  options={optSituations}
                  disabled={isPending}
                />
              </Field>
              <Field label="Nombre d'enfants à charge" filled={filled.nb_enfants}>
                <input type="number" min="0" style={inp()} value={form.nb_enfants}
                  onChange={set('nb_enfants')} placeholder="0" disabled={isPending} />
              </Field>
              {/* ── Photo de profil — avatar picker ───────────────── */}
              <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem', padding: '0.25rem 0 0.1rem' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  style={{ display: 'none' }}
                  onChange={handlePhotoChange}
                  disabled={isPending}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isPending}
                  style={{
                    width: 88, height: 88, borderRadius: '50%',
                    border: photoPreview ? '2.5px solid #1a3a6b' : '2px dashed #cbd5e1',
                    background: photoPreview ? 'transparent' : '#f8fafc',
                    cursor: isPending ? 'not-allowed' : 'pointer',
                    position: 'relative', overflow: 'hidden', padding: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, transition: 'border-color 0.2s',
                  }}
                >
                  {photoPreview
                    ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoPreview} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )
                    : <User size={34} color="#cbd5e1" />
                  }
                  <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0, height: 26,
                    background: 'rgba(26,58,107,0.78)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem',
                  }}>
                    <Camera size={12} color="#fff" />
                    <span style={{ fontSize: '0.6rem', color: '#fff', fontWeight: '700', letterSpacing: '0.02em' }}>PHOTO</span>
                  </div>
                </button>
                {photoPreview ? (
                  <button
                    type="button"
                    onClick={removePhoto}
                    disabled={isPending}
                    style={{ fontSize: '0.7rem', color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '0.1rem 0.3rem' }}
                  >
                    Supprimer la photo
                  </button>
                ) : (
                  <span style={{ fontSize: '0.71rem', color: '#94a3b8', textAlign: 'center', lineHeight: '1.5' }}>
                    Cliquez pour ajouter une photo
                    <br />
                    <span style={{ fontSize: '0.67rem' }}>JPG ou PNG · max 5 Mo</span>
                  </span>
                )}
              </div>
            </div>
          </>
        );

      /* ─── Tab 2 : Coordonnées ────────────────────────────────── */
      case 1:
        return (
          <>
            <SectionHeading>Coordonnées</SectionHeading>
            <div style={grid2}>
              <Field label="Téléphone mobile" required filled={filled.telephone}>
                <input type="tel" style={inp()} value={form.telephone} onChange={set('telephone')}
                  placeholder="Ex : 077 12 34 56" disabled={isPending} />
              </Field>
              <Field label="Email personnel" required filled={filled.email_personnel}>
                <input type="email" style={inp()} value={form.email_personnel}
                  onChange={set('email_personnel')} placeholder="Ex : prenom.nom@email.com"
                  disabled={isPending} />
              </Field>
              <Field label="Adresse de résidence" required filled={filled.adresse}>
                <input style={inp()} value={form.adresse} onChange={set('adresse')}
                  placeholder="Ex : Avenue du Gabon, Akébé" disabled={isPending} />
              </Field>
              <Field label="Ville" required filled={filled.ville}>
                <input style={inp()} value={form.ville} onChange={set('ville')}
                  placeholder="Ex : LIBREVILLE" disabled={isPending} />
              </Field>
              <Field label="Téléphone fixe" filled={filled.telephone_fixe}>
                <input type="tel" style={inp()} value={form.telephone_fixe}
                  onChange={set('telephone_fixe')} placeholder="Ex : 011 72 34 56"
                  disabled={isPending} />
              </Field>
              <Field label="Contact d'urgence" filled={filled.contact_urgence}>
                <input type="tel" style={inp()} value={form.contact_urgence}
                  onChange={set('contact_urgence')} placeholder="Ex : 066 78 90 12"
                  disabled={isPending} />
              </Field>
            </div>
          </>
        );

      /* ─── Tab 3 : Informations professionnelles ─────────────── */
      case 2:
        return (
          <>
            <SectionHeading>Informations professionnelles</SectionHeading>
            <div style={grid2}>
              <Field label="Poste / Fonction" required filled={filled.poste}>
                <FormSelect
                  value={form.poste}
                  onChange={setVal('poste')}
                  options={optPostes}
                  loading={refsLoading && optPostes.length === 0}
                  placeholder="— Sélectionner un poste —"
                  disabled={isPending}
                />
              </Field>
              <Field label="Type de contrat" required filled={filled.type_contrat}>
                <FormSelect
                  value={form.type_contrat}
                  onChange={setVal('type_contrat')}
                  options={optContrats}
                  disabled={isPending}
                />
              </Field>
              <Field label="Date d'embauche" required filled={filled.date_embauche}>
                <input type="date" style={inp()} value={form.date_embauche}
                  onChange={set('date_embauche')} disabled={isPending} />
              </Field>
              <Field label="Manager (Chef de Secteur)" required filled={filled.manager_id}>
                <FormSelect
                  value={form.manager_id}
                  onChange={setVal('manager_id')}
                  options={optManagers}
                  loading={refsLoading && optManagers.length === 0}
                  placeholder="— Sélectionner un manager —"
                  disabled={isPending}
                />
              </Field>
              <Field label="Agence (unité de travail)" required filled={filled.agence_id}>
                <FormSelect
                  value={form.agence_id}
                  onChange={setVal('agence_id')}
                  options={optAgences}
                  loading={refsLoading && optAgences.length === 0}
                  placeholder="— Sélectionner une agence —"
                  disabled={isPending}
                />
              </Field>
              <Field label="Catégorie conventionnelle" required filled={filled.categorie_id}>
                <FormSelect
                  value={form.categorie_id}
                  onChange={setVal('categorie_id')}
                  options={optCategories}
                  loading={refsLoading && optCategories.length === 0}
                  placeholder="— Sélectionner une catégorie —"
                  disabled={isPending}
                />
              </Field>
              <Field label="Direction" required filled={filled.direction_id}>
                <FormSelect
                  value={form.direction_id}
                  onChange={setVal('direction_id')}
                  options={optDirections}
                  loading={refsLoading && optDirections.length === 0}
                  placeholder="— Sélectionner une direction —"
                  disabled={isPending}
                />
              </Field>
            </div>
          </>
        );

      /* ─── Tab 4 : Paie & administratives ────────────────────── */
      case 3:
        return (
          <>
            <SectionHeading>Informations paie &amp; administratives</SectionHeading>
            <div style={grid2}>
              <Field label="Salaire de base mensuel (XAF)" required filled={filled.salaire_base}>
                <input type="number" min="0" step="1000" style={inp()} value={form.salaire_base}
                  onChange={set('salaire_base')} placeholder="Ex : 350 000" disabled={isPending} />
              </Field>
              <Field label="Échelon" required filled={filled.echelon}>
                <FormSelect
                  value={form.echelon}
                  onChange={setVal('echelon')}
                  options={optEchelons}
                  placeholder="— Sélectionner un échelon —"
                  disabled={isPending}
                />
              </Field>
              <Field label="Mode de paiement" required filled={filled.mode_paiement}>
                <FormSelect
                  value={form.mode_paiement}
                  onChange={setVal('mode_paiement')}
                  options={optModesPaiement}
                  disabled={isPending}
                />
              </Field>
              <Field label="N° CNSS Employeur" required filled={filled.numero_cnss_employeur}>
                <input style={inp()} value={form.numero_cnss_employeur}
                  onChange={set('numero_cnss_employeur')} placeholder="Ex : 9876543210"
                  disabled={isPending} />
              </Field>
              <Field label="N° CNSS Employé" filled={filled.numero_cnss}>
                <input style={inp()} value={form.numero_cnss} onChange={set('numero_cnss')}
                  placeholder="Ex : 1234567890" disabled={isPending} />
              </Field>
              <Field label="N° IFU" filled={filled.numero_ifu}>
                <input style={inp()} value={form.numero_ifu} onChange={set('numero_ifu')}
                  placeholder="Ex : 202300001234" disabled={isPending} />
              </Field>
              <Field label="N° CNAMGS" filled={filled.numero_cnamgs}>
                <input style={inp()} value={form.numero_cnamgs} onChange={set('numero_cnamgs')}
                  placeholder="Ex : CNAMGS-00123" disabled={isPending} />
              </Field>
            </div>
          </>
        );

      /* ─── Tab 5 : Informations bancaires ────────────────────── */
      case 4:
        return (
          <>
            <SectionHeading>Informations bancaires</SectionHeading>
            <div style={grid2}>
              <Field label="Nom de la banque" filled={filled.banque}>
                <FormSelect
                  value={form.banque}
                  onChange={setVal('banque')}
                  options={optBanques}
                  placeholder="— Sélectionner une banque —"
                  disabled={isPending}
                />
              </Field>
              <Field label="RIB" filled={filled.rib}>
                <input style={inp()} value={form.rib} onChange={set('rib')}
                  placeholder="Ex : 10001 00001 12345678 90 12" disabled={isPending} />
              </Field>
              <Field label="IBAN" filled={filled.iban}>
                <input style={inp()} value={form.iban} onChange={set('iban')}
                  placeholder="Ex : GA00 1000 1000 0112 3456 7890 12" disabled={isPending} />
              </Field>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '0.75rem' }}>
              Les informations bancaires sont optionnelles mais nécessaires pour les virements de salaire.
            </p>
          </>
        );

      default:
        return null;
    }
  }

  /* ── Barre de progression ─────────────────────────────────────── */

  const filledCount = ALL_REQUIRED.filter((f) => filled[f]).length;
  const progressPct = Math.round((filledCount / ALL_REQUIRED.length) * 100);

  /* ── Rendu principal ─────────────────────────────────────────── */

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogPortal>
        <DialogOverlay className="bg-black/50" />
        <RadixDialog.Content
          className="fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
          style={{
            width: '92vw',
            maxWidth: '880px',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            background: '#ffffff',
            borderRadius: '12px',
            boxShadow: '0 20px 64px rgba(0,0,0,0.26)',
            overflow: 'hidden',
          }}
        >

          {/* ── Écran de succès ─────────────────────────────────── */}
          {isSuccess && (
            <div style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '3rem 2.5rem',
              gap: '1.25rem',
              textAlign: 'center',
            }}>
              <div style={{
                width: 72, height: 72, borderRadius: '50%',
                background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <CheckCircle2 size={38} color="#16a34a" strokeWidth={1.8} />
              </div>
              <div>
                <p style={{ fontSize: '1.2rem', fontWeight: '800', color: '#1a2340', margin: '0 0 0.4rem' }}>
                  {isEdit ? 'Employé modifié avec succès !' : 'Employé créé avec succès !'}
                </p>
                {createdName && (
                  <p style={{ fontSize: '0.9rem', color: '#6b7a99', margin: 0 }}>
                    <span style={{ fontWeight: '700', color: '#1a3a6b' }}>{createdName}</span>{' '}
                    {isEdit ? 'a bien été mis à jour.' : 'a bien été ajouté au système.'}
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  onClick={() => {
                    setIsSuccess(false);
                    setForm(INITIAL);
                    setActiveTab(0);
                    setSubmitError(null);
                    setCreatedName('');
                    setPhotoPreview('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={{
                    padding: '0.65rem 1.5rem', border: '1px solid #e2e8f0',
                    borderRadius: '8px', background: '#fff', color: '#374660',
                    fontWeight: '600', fontSize: '0.85rem', cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  + Ajouter un autre
                </button>
                <button
                  onClick={onClose}
                  style={{
                    padding: '0.65rem 1.75rem', border: 'none',
                    borderRadius: '8px', background: '#1a3a6b', color: '#fff',
                    fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  Fermer
                </button>
              </div>
            </div>
          )}

          {/* ── En-tête ─────────────────────────────────────────── */}
          <div style={{ padding: '1.5rem 1.75rem 0', flexShrink: 0, display: isSuccess ? 'none' : undefined }}>
            <DialogHeader>
              <DialogTitle style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1a2340' }}>
                {isEdit ? 'Modifier l\'employé' : 'Ajouter un nouvel employé'}
              </DialogTitle>
              <p style={{ fontSize: '0.8rem', color: '#6b7a99', marginTop: '0.2rem' }}>
                {isEdit
                  ? 'Modifiez les informations et sauvegardez.'
                  : <>Complétez les informations dans chaque section. Les champs{' '}<span style={{ color: '#ef4444', fontWeight: '700' }}>*</span> sont obligatoires.</>
                }
              </p>
            </DialogHeader>

            <button
              onClick={onClose}
              disabled={isPending}
              style={{
                position: 'absolute', top: '1rem', right: '1rem',
                background: 'transparent', border: 'none',
                cursor: isPending ? 'not-allowed' : 'pointer',
                color: '#94a3b8', padding: '0.25rem', borderRadius: '4px',
              }}
            >
              <X size={18} />
            </button>

            {/* Barre de progression globale */}
            <div style={{ marginTop: '1rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                <span style={{ fontSize: '0.72rem', color: '#6b7a99' }}>
                  Progression des champs obligatoires
                </span>
                <span style={{ fontSize: '0.72rem', fontWeight: '700', color: canSubmit ? '#22c55e' : '#6b7a99' }}>
                  {filledCount}/{ALL_REQUIRED.length} — {progressPct}%
                </span>
              </div>
              <div style={{ height: '4px', background: '#f1f5f9', borderRadius: '2px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${progressPct}%`,
                    background: canSubmit ? '#22c55e' : '#1a3a6b',
                    borderRadius: '2px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>

            {/* Navigation onglets — 5 en une seule rangée */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: '0.35rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              {TABS.map((tab) => (
                <TabButton
                  key={tab.id}
                  tab={tab}
                  active={activeTab === tab.id}
                  complete={tabStatus[tab.id].complete}
                  hasError={tabStatus[tab.id].hasError}
                  onClick={() => setActiveTab(tab.id)}
                />
              ))}
            </div>
          </div>

          {/* ── Corps de l'onglet ────────────────────────────────── */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.75rem' }}>
            {submitError && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px',
                padding: '0.6rem 1rem', fontSize: '0.82rem', color: '#dc2626',
                fontWeight: '500', marginBottom: '1rem',
              }}>
                {submitError}
              </div>
            )}
            {isFetching ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', padding: '3rem 0' }}>
                <RefreshCw size={24} color="#cbd5e1" strokeWidth={1.5} className="animate-spin" />
                <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Chargement des données…</span>
              </div>
            ) : renderTab()}
          </div>

          {/* ── Footer ──────────────────────────────────────────── */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '1rem 1.75rem', borderTop: '1px solid #f1f5f9', flexShrink: 0,
          }}>
            {/* Navigation précédent / suivant */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {activeTab > 0 && (
                <button onClick={() => setActiveTab((p) => p - 1)} disabled={isPending} style={navBtnStyle}>
                  ← Précédent
                </button>
              )}
              {activeTab < TABS.length - 1 && (
                <button onClick={() => setActiveTab((p) => p + 1)} disabled={isPending} style={navBtnStyle}>
                  Suivant →
                </button>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {!canSubmit && (
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  Remplissez tous les champs obligatoires
                </span>
              )}
              <button
                onClick={onClose}
                disabled={isPending}
                style={{
                  padding: '0.65rem 1.5rem', border: 'none', borderRadius: '6px',
                  background: '#e2e8f0', color: '#374660', fontWeight: '600',
                  fontSize: '0.85rem', cursor: isPending ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit', opacity: isPending ? 0.6 : 1,
                }}
              >
                Annuler
              </button>
              <button
                onClick={() => { void handleSubmit(); }}
                disabled={!canSubmit || isPending}
                title={!canSubmit ? 'Remplissez tous les champs obligatoires pour activer ce bouton' : undefined}
                style={{
                  padding: '0.65rem 1.75rem', border: 'none', borderRadius: '6px',
                  background: isPending ? '#94a3b8' : canSubmit ? '#1a3a6b' : '#cbd5e1',
                  color: canSubmit || isPending ? '#fff' : '#94a3b8',
                  fontWeight: '700', fontSize: '0.85rem',
                  cursor: !canSubmit || isPending ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', gap: '0.4rem',
                  transition: 'background 0.2s',
                }}
              >
                {isPending
                  ? <><RefreshCw size={13} className="animate-spin" /> {isEdit ? 'Modification…' : 'Création…'}</>
                  : canSubmit
                    ? <><CheckCircle2 size={14} /> {isEdit ? 'Enregistrer les modifications' : 'Créer l\'employé'}</>
                    : isEdit ? 'Enregistrer les modifications' : 'Créer l\'employé'
                }
              </button>
            </div>
          </div>

        </RadixDialog.Content>
      </DialogPortal>
    </Dialog>
  );
}

const navBtnStyle: React.CSSProperties = {
  padding: '0.55rem 1.1rem', border: '1px solid #e2e8f0', borderRadius: '6px',
  background: '#fff', fontSize: '0.82rem', color: '#374660', cursor: 'pointer',
  fontFamily: 'inherit', fontWeight: '600',
};
