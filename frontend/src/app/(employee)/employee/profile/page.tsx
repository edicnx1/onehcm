'use client';

import React from 'react';
import { 
  Camera, 
  Loader2,
  Lock,
  Pencil,
  Save,
  Plus,
  GripVertical,
  FileText,
  MapPin,
  Phone,
  Briefcase,
  ShieldCheck,
  CreditCard,
  ShieldAlert
} from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { useEmployeeProfile } from '@/domains/employee/profile/hooks/useEmployeeProfile';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import { useUiStore } from '@/domains/shared/uiStore';
import { FloatingField } from '@/components/shared';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';



// Reusable Profile Field Component - Exact match with FloatingField
const ProfileField = ({ 
  label, 
  value, 
  isLocked = false, 
  onChange,
  type = 'text' as 'text' | 'date'
}: { 
  label: string, 
  value: string | number, 
  isLocked?: boolean,
  onChange?: (val: string) => void,
  type?: 'text' | 'date'
}) => (
  <div className="w-full">
    <FloatingField label={label} value={String(value)} type={type}>
      <div className="relative group">
        <Input
          type={type}
          value={value || ''}
          readOnly={isLocked}
          onChange={(e) => onChange?.(e.target.value)}
          className={cn(
            "h-[42px] text-[0.875rem] text-[#1a2340] rounded-lg transition-all outline-none",
            isLocked 
              ? "bg-[#f1f5f9] text-slate-400 border border-slate-200 cursor-not-allowed pr-10" 
              : "bg-white border-2 border-[#173F7A] shadow-sm focus:bg-white"
          )}
        />
        {isLocked && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300">
            <Lock size={14} />
          </div>
        )}
      </div>
    </FloatingField>
  </div>
);

export default function ProfilePage() {
  const { profile, isLoading, updateProfile } = useEmployeeProfile();
  const { setSidebarOpen } = useUiStore();
  const [activeTab, setActiveTab] = React.useState('Informations personnelles');

  // Form Data State
  const [formData, setFormData] = React.useState({
    situationMatrimoniale: '',
    nbEnfants: '0',
    adresse: '',
    ville: '',
    telPrincipal: '',
    telSecondaire: '',
    emailPersonnel: '',
    lieuNaissance: '',
    nationalite: '',
    sexe: '',
    numeroCNSS: '',
    numeroCNAMGS: '',
    banque: '',
    rib: '',
    iban: '',
    numeroCompte: '',
    agenceBancaire: '',
    modePaiement: '',
    urgenceNom: '',
    urgenceLien: '',
    urgenceTel: ''
  });

  const [isEditing, setIsEditing] = React.useState(false);
  const [isDirty, setIsDirty] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [integrationToast, setIntegrationToast] = React.useState(false);

  // Sync profile data when loaded
  React.useEffect(() => {
    if (profile) {
      setFormData(prev => ({
        ...prev,
        situationMatrimoniale: profile.situationMatrimoniale || 'Aucune donnée',
        nbEnfants: profile.nbEnfants?.toString() || '0',
        adresse: profile.adresse || 'Aucune donnée',
        ville: profile.ville || 'Aucune donnée',
        telPrincipal: profile.telephone || 'Aucune donnée',
        telSecondaire: profile.telephoneFixe || 'Aucune donnée',
        emailPersonnel: profile.emailPersonnel || 'Aucune donnée',
        lieuNaissance: profile.lieuNaissance || 'Aucune donnée',
        nationalite: profile.nationalite || 'Aucune donnée',
        sexe: profile.genre || 'Aucune donnée',
        numeroCNSS: profile.numeroCNSS || 'Aucune donnée',
        numeroCNAMGS: profile.numeroCNAMGS || 'Aucune donnée',
        banque: profile.banque || 'Aucune donnée',
        rib: profile.rib || 'Aucune donnée',
        iban: profile.iban || 'Aucune donnée',
        numeroCompte: profile.numeroCompte || 'Aucune donnée',
        agenceBancaire: profile.agenceBancaire || 'Aucune donnée',
        modePaiement: profile.modePaiement || 'Aucune donnée',
        urgenceNom: profile.contactUrgence?.split(' - ')[0] || 'Aucune donnée',
        urgenceLien: profile.contactUrgence?.split(' - ')[1] || 'Aucune donnée',
        urgenceTel: profile.contactUrgence?.split(' - ')[2] || 'Aucune donnée'
      }));
    }
  }, [profile]);

  const tabs = [
    'Informations personnelles',
    'Informations professionnelles',
    'Coordonnées bancaires',
    // 'Documents'
  ];

  const { user } = useAuthStore();
  const fullNameFromProfile = `${profile?.prenom ?? ''} ${profile?.nom ?? ''}`.trim();
  const fullName = fullNameFromProfile 
    ? fullNameFromProfile 
    : user?.name 
      ? user.name 
      : isLoading ? 'Chargement...' : 'Utilisateur';

  if (isLoading && !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#f8fafc]">
        <Loader2 size={40} className="text-[#173F7A] animate-spin" />
        <p className="text-sm font-medium text-slate-600">Chargement de votre profil...</p>
      </div>
    );
  }

  const updateField = (field: string, val: string) => {
    setFormData(prev => ({ ...prev, [field]: val }));
    setIsDirty(true);
  };

  const handleModifierClick = () => {
    if (isEditing) {
      setIsEditing(false);
      setIsDirty(false);
    } else {
      setIsEditing(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans w-full animate-in fade-in duration-500 relative">
      
      {/* ── MOBILE VIEW ─────────────────────────────────────────────────── */}
      <div className="lg:hidden flex flex-col w-full pb-20">
        {/* Premium Mobile Header */}
        <div className="bg-[#173F7A] pt-12 pb-10 px-6 flex flex-col items-center gap-4 relative">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="absolute left-6 top-14 p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <GripVertical className="text-white/80" size={24} />
          </button>
          
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border-4 border-white/10 shadow-xl">
              {profile?.avatar ? (
                <Image src={profile.avatar} alt={fullName} width={96} height={96} className="object-cover" />
              ) : (
                <div className="text-white bg-slate-300 w-full h-full flex items-center justify-center">
                  <Camera size={40} />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-[22px] font-bold text-white tracking-tight">{fullName}</h1>
            <p className="text-[13px] font-medium text-white/60 tracking-tight">{profile?.email || 'julienne@seeg.com'}</p>
            <p className="text-[14px] font-bold text-white tracking-tight mt-1">{profile?.poste || 'Gestionnaire paie'} - SEEG</p>
          </div>
        </div>

        {/* Mobile Tabs */}
        {/* Mobile Tabs - 2x2 Grid Layout */}
        <div className="bg-white border-b border-slate-100 sticky top-0 z-40">
          <div className="grid grid-cols-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "py-4 text-[11px] font-bold transition-all relative border-b border-r border-slate-50 flex items-center justify-center text-center px-2",
                  activeTab === tab ? "text-[#173F7A] bg-blue-50/20" : "text-slate-400"
                )}
              >
                {tab}
                {activeTab === tab && (
                  <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#173F7A]"></div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Content Panels */}
        <div className="p-4 flex flex-col gap-4">
          {activeTab === 'Informations personnelles' && (
            <>
              {/* Informations personnelles Card */}
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-3">
                    <FileText size={20} className="text-slate-400" />
                    <h2 className="text-[15px] font-bold text-slate-900">Informations personnelles</h2>
                  </div>
                  <button 
                    onClick={handleModifierClick}
                    className="flex items-center gap-2 px-4 py-2 bg-[#173F7A] text-white rounded-lg text-[12px] font-bold shadow-sm"
                  >
                    <Pencil size={14} />
                    Modifier
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  <ProfileField label="Matricule" value={profile?.matricule || 'Aucune donnée'} isLocked />
                  <ProfileField label="Nom" value={profile?.nom || 'Aucune donnée'} isLocked />
                  <ProfileField label="Prénom" value={profile?.prenom || 'Aucune donnée'} isLocked />
                  <ProfileField label="Date de naissance" value={profile?.dateNaissance ? format(new Date(profile.dateNaissance), 'dd/MM/yyyy') : 'Aucune donnée'} isLocked />
                  <ProfileField label="Lieu de naissance" value={profile?.lieuNaissance || 'Aucune donnée'} isLocked />
                  <ProfileField label="Nationalité" value={profile?.nationalite || 'Aucune donnée'} isLocked />
                  <ProfileField label="Sexe" value={formData.sexe || 'Aucune donnée'} isLocked={!isEditing} onChange={(val) => updateField('sexe', val)} />
                  <ProfileField label="Situation matrimoniale" value={formData.situationMatrimoniale || 'Aucune donnée'} isLocked={!isEditing} onChange={(val) => updateField('situationMatrimoniale', val)} />
                  <ProfileField label="Nombre d'enfants" value={formData.nbEnfants || '0'} isLocked={!isEditing} onChange={(val) => updateField('nbEnfants', val)} />
                </div>
              </div>

              {/* Coordonnées Card */}
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-3">
                    <MapPin size={20} className="text-slate-400" />
                    <h2 className="text-[15px] font-bold text-slate-900">Coordonnées</h2>
                  </div>
                  <button 
                    onClick={handleModifierClick}
                    className="flex items-center gap-2 px-4 py-2 bg-[#173F7A] text-white rounded-lg text-[12px] font-bold shadow-sm"
                  >
                    <Pencil size={14} /> {isEditing ? 'Verrouiller' : 'Modifier'}
                  </button>
                </div>
                <div className="flex flex-col gap-3">
                  <ProfileField label="Adresse" value={formData.adresse} isLocked={!isEditing} onChange={(val) => updateField('adresse', val)} />
                  <ProfileField label="Ville" value={formData.ville} isLocked={!isEditing} onChange={(val) => updateField('ville', val)} />
                  <ProfileField label="Téléphone principal" value={formData.telPrincipal} isLocked={!isEditing} onChange={(val) => updateField('telPrincipal', val)} />
                  <ProfileField label="Téléphone secondaire" value={formData.telSecondaire} isLocked={!isEditing} onChange={(val) => updateField('telSecondaire', val)} />
                  <ProfileField label="Email personnel" value={formData.emailPersonnel} isLocked={!isEditing} onChange={(val) => updateField('emailPersonnel', val)} />
                </div>
              </div>

              {/* Urgence Card */}
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-3">
                    <Phone size={20} className="text-slate-400" />
                    <h2 className="text-[15px] font-bold text-slate-900">Urgence</h2>
                  </div>
                  <button 
                    onClick={handleModifierClick}
                    className="flex items-center gap-2 px-4 py-2 bg-[#173F7A] text-white rounded-lg text-[12px] font-bold shadow-sm"
                  >
                    <Pencil size={14} /> {isEditing ? 'Verrouiller' : 'Modifier'}
                  </button>
                </div>
                <div className="flex flex-col gap-3">
                  <ProfileField label="Nom et prénom" value={formData.urgenceNom} isLocked={!isEditing} onChange={(val) => updateField('urgenceNom', val)} />
                  <ProfileField label="Lien de parenté" value={formData.urgenceLien} isLocked={!isEditing} onChange={(val) => updateField('urgenceLien', val)} />
                  <ProfileField label="Téléphone" value={formData.urgenceTel} isLocked={!isEditing} onChange={(val) => updateField('urgenceTel', val)} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'Informations professionnelles' && (
            <>
              {/* Informations professionnelles Card */}
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-3">
                    <Briefcase size={20} className="text-slate-400" />
                    <h2 className="text-[15px] font-bold text-slate-900">Informations professionnelles</h2>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Poste / Fonction</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.poste || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Unité / Service</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.direction || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Collège</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.college || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Catégorie</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.categorie || profile?.categorieId || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Échelon</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.echelon || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Agence</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.agence || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Type de contrat</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.typeContrat || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Date d&apos;embauche</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.dateEmbauche ? format(new Date(profile.dateEmbauche), 'dd/MM/yyyy') : 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Statut</span>
                    <div className="px-2 py-0.5 bg-[#DCFCE7] text-[#16A34A] rounded-md text-[10px] font-bold flex items-center gap-1.5 border border-[#BBF7D0]">
                      <span className="w-1 h-1 rounded-full bg-[#16A34A]"></span>
                      {profile?.status || 'Actif'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Fiscal/Social Info Card */}
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={20} className="text-slate-400" />
                    <h2 className="text-[15px] font-bold text-slate-900">Fiscal & Social</h2>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">N° CNSS</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.numeroCNSS || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">N° CNSS employeur</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.numeroCNSSEmployeur || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">N° CNAMGS</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.numeroCNAMGS || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">N° IFU</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.numeroIFU || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Nombre de parts fiscales</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.nombrePartsFiscales || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Situation fiscale</span>
                    <p className="text-[13px] font-bold text-slate-800">{profile?.situationFiscale || 'Aucune donnée'}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'Coordonnées bancaires' && (
            <div className="flex flex-col gap-4">
              {/* Alert Banner */}
              <div className="bg-[#FFF7ED] border border-[#FFEDD5] rounded-xl p-6 flex gap-4">
                <div className="w-10 h-10 bg-white rounded-xl border border-[#FED7AA] flex items-center justify-center shrink-0 shadow-sm">
                  <ShieldAlert size={20} className="text-[#F97316]" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-[14px] font-bold text-[#9A3412]">Modification soumise au RH</h3>
                  <p className="text-[12px] font-medium text-[#C2410C] leading-relaxed">
                    Toute modification des coordonnées bancaires doit être validée par le RH avant d&apos;être prise en compte.<br/>
                    Une demande de modification sera soumise à votre correspondant RH.
                  </p>
                </div>
              </div>

              {/* Compte bancaire Card */}
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-3">
                    <CreditCard size={20} className="text-slate-400" />
                    <h2 className="text-[15px] font-bold text-slate-900">Compte bancaire</h2>
                  </div>
                  <button onClick={() => {
                    setIntegrationToast(true);
                    setTimeout(() => setIntegrationToast(false), 3000);
                  }} className="flex items-center gap-2 px-6 py-2.5 bg-[#173F7A] text-white rounded-xl text-[13px] font-bold shadow-md hover:bg-[#1e4b8f] transition-all">
                    <Pencil size={16} /> Demander modification
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Banque</span>
                    <p className="text-[13px] font-bold text-slate-800">{formData.banque || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">N° de compte</span>
                    <p className="text-[13px] font-bold text-slate-800">{formData.numeroCompte || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">IBAN / RIB</span>
                    <p className="text-[13px] font-bold text-slate-800">{formData.iban || formData.rib || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Agence</span>
                    <p className="text-[13px] font-bold text-slate-800">{formData.agenceBancaire || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-4">
                    <span className="text-[13px] font-medium text-slate-400">Mode de versement</span>
                    <p className="text-[13px] font-bold text-slate-800">{formData.modePaiement || 'Aucune donnée'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* {activeTab === 'Documents' && (
            <div className="bg-white rounded-[20px] shadow-sm border border-slate-50 p-6 flex flex-col gap-6">
              <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
                <FileText size={20} className="text-slate-400" />
                <h2 className="text-[15px] font-bold text-slate-900">Mes documents officiels</h2>
              </div>
              <div className="flex flex-col gap-3">
                <DocumentRow title="Carte Nationale d'identité" subtitle="Expire le 14/08/2028" />
                <DocumentRow title="Contrat de travail" subtitle="CDI · Signé le 02/06/2010" />
                <DocumentRow title="Attestation de travail" subtitle="Générée le 01/11/2025" />
                <DocumentRow title="Diplôme / Niveau d'étude" subtitle="BTS Gestion Commerciale" />
                <DocumentRow title="RIB bancaire" subtitle="BGD Libreville" />
              </div>
            </div>
          )} */}
        </div>
      </div>

      {/* ── DESKTOP VIEW ────────────────────────────────────────────────── */}
      <div className="hidden lg:flex flex-col px-8 py-10 gap-10 max-w-[1400px] mx-auto w-full">
        {/* Profile Header Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-8 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden border border-slate-100">
                {profile?.avatar ? (
                  <Image src={profile.avatar} alt={fullName} width={80} height={80} className="object-cover" />
                ) : (
                  <div className="text-white bg-slate-300 w-full h-full flex items-center justify-center">
                    <Camera size={32} />
                  </div>
                )}
              </div>
              <div className="absolute bottom-0 right-0 w-5 h-5 bg-[#173F7A] rounded-full border-2 border-white flex items-center justify-center">
                <Plus size={10} className="text-white" strokeWidth={4} />
              </div>
            </div>
            
            <div className="flex flex-col gap-1">
              <h1 className="text-[26px] font-bold text-slate-900 tracking-tight leading-none">{fullName}</h1>
              <p className="text-[13px] font-medium text-slate-400">
                {profile?.poste || 'Agent Facturation'} · {profile?.agence || 'Service Exploitation'}
              </p>
              <div className="flex items-center mt-1">
                <div className="px-2 py-0.5 bg-[#DCFCE7] text-[#16A34A] rounded-md text-[10px] font-bold flex items-center gap-1.5 border border-[#BBF7D0]">
                  <span className="w-1 h-1 rounded-full bg-[#16A34A]"></span>
                  Actif
                </div>
              </div>
            </div>
          </div>

          <button 
            disabled={activeTab === 'Informations professionnelles' || activeTab === 'Coordonnées bancaires'}
            onClick={handleModifierClick}
            className={`flex items-center gap-3 px-5 py-2.5 rounded-md text-[13px] font-bold transition-all shadow-sm ${
              (activeTab === 'Informations professionnelles' || activeTab === 'Coordonnées bancaires')
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : isEditing 
                ? 'bg-orange-500 text-white hover:bg-orange-600'
                : 'bg-[#173F7A] text-white hover:bg-[#11274c]'
            }`}
          >
            <Pencil size={16} />
            {isEditing ? 'Annuler' : 'Modifier'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-center gap-16 px-10">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 text-[13px] font-bold transition-all relative whitespace-nowrap ${
                activeTab === tab ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {tab}
              {activeTab === tab && (
                <div className="absolute bottom-0 -left-4 -right-4 h-[4px] bg-[#173F7A] rounded-full"></div>
              )}
            </button>
          ))}
        </div>

        {/* Information Panels */}
        <div className="flex flex-col gap-8 pb-20 animate-in fade-in slide-in-from-bottom-2 duration-500">
          {activeTab === 'Informations personnelles' && (
            <>
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-8 flex flex-col gap-8">
                <div className="flex flex-col gap-1">
                  <h2 className="text-[18px] font-bold text-slate-800">Informations personnelles</h2>
                  <p className="text-[11px] text-slate-400 font-medium italic">
                    Les champs grisés sont gérés par le RH et ne peuvent pas être modifiés.
                  </p>
                </div>
                <div className="flex flex-col gap-2.5">
                  <ProfileField label="Matricule" value={profile?.matricule || 'Aucune donnée'} isLocked />
                  <ProfileField label="Nom" value={profile?.nom || 'Aucune donnée'} isLocked />
                  <ProfileField label="Prénom" value={profile?.prenom || 'Aucune donnée'} isLocked />
                  <ProfileField label="Date de naissance" value={profile?.dateNaissance ? format(new Date(profile.dateNaissance), 'dd/MM/yyyy') : 'Aucune donnée'} isLocked />
                  <ProfileField label="Lieu de naissance" value={profile?.lieuNaissance || 'Aucune donnée'} isLocked />
                  <ProfileField label="Nationalité" value={profile?.nationalite || 'Aucune donnée'} isLocked />
                  <ProfileField label="Sexe" value={formData.sexe || 'Aucune donnée'} isLocked={!isEditing} onChange={(val) => updateField('sexe', val)} />
                  <ProfileField label="Situation matrimoniale" value={formData.situationMatrimoniale || 'Aucune donnée'} isLocked={!isEditing} onChange={(val) => updateField('situationMatrimoniale', val)} />
                  <ProfileField label="Nombre d'enfants" value={formData.nbEnfants || '0'} isLocked={!isEditing} onChange={(val) => updateField('nbEnfants', val)} />
                </div>
              </div>
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-8 flex flex-col gap-8">
                <h2 className="text-[18px] font-bold text-slate-800">Coordonnées</h2>
                <div className="flex flex-col gap-2.5">
                  <ProfileField label="Adresse" value={formData.adresse} isLocked={!isEditing} onChange={(val) => updateField('adresse', val)} />
                  <ProfileField label="Ville" value={formData.ville} isLocked={!isEditing} onChange={(val) => updateField('ville', val)} />
                  <ProfileField label="Téléphone principal" value={formData.telPrincipal} isLocked={!isEditing} onChange={(val) => updateField('telPrincipal', val)} />
                  <ProfileField label="Téléphone secondaire" value={formData.telSecondaire} isLocked={!isEditing} onChange={(val) => updateField('telSecondaire', val)} />
                  <ProfileField label="Email personnel" value={formData.emailPersonnel} isLocked={!isEditing} onChange={(val) => updateField('emailPersonnel', val)} />
                </div>
              </div>
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-8 flex flex-col gap-8">
                <h2 className="text-[18px] font-bold text-slate-800">Personne à contacter en cas d&apos;urgence</h2>
                <div className="flex flex-col gap-2.5">
                  <ProfileField label="Nom et prénom" value={formData.urgenceNom} isLocked={!isEditing} onChange={(val) => updateField('urgenceNom', val)} />
                  <ProfileField label="Lien de parenté" value={formData.urgenceLien} isLocked={!isEditing} onChange={(val) => updateField('urgenceLien', val)} />
                  <ProfileField label="Téléphone" value={formData.urgenceTel} isLocked={!isEditing} onChange={(val) => updateField('urgenceTel', val)} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'Informations professionnelles' && (
            <>
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-8 flex flex-col gap-8">
                <div className="flex flex-col gap-1">
                  <h2 className="text-[18px] font-bold text-slate-800">Informations professionnelles</h2>
                  <p className="text-[11px] text-slate-400 font-medium italic">
                    Ces informations sont gérées exclusivement par le RH - Lecture seule
                  </p>
                </div>
                <div className="flex flex-col gap-2.5">
                  <ProfileField label="Poste / Fonction" value={profile?.poste || 'Aucune donnée'} isLocked />
                  <ProfileField label="Unité / Service" value={profile?.direction || 'Aucune donnée'} isLocked />
                  <ProfileField label="Collège" value={profile?.college || 'Aucune donnée'} isLocked />
                  <ProfileField label="Catégorie" value={profile?.categorie || profile?.categorieId?.toString() || 'Aucune donnée'} isLocked />
                  <ProfileField label="Échelon" value={profile?.echelon || 'Aucune donnée'} isLocked />
                  <ProfileField label="Type de contrat" value={profile?.typeContrat || 'Aucune donnée'} isLocked />
                  <ProfileField label="Mode de paiement" value={profile?.modePaiement || 'Aucune donnée'} isLocked />
                  <ProfileField label="Date d'embauche" value={profile?.dateEmbauche ? format(new Date(profile.dateEmbauche), 'dd/MM/yyyy') : 'Aucune donnée'} isLocked />
                  <ProfileField label="Ancienneté" value={profile?.anciennete || 'Aucune donnée'} isLocked />
                  <ProfileField label="Province" value={profile?.province || 'Aucune donnée'} isLocked />
                  <ProfileField label="Ville" value={profile?.ville || 'Aucune donnée'} isLocked />
                  <ProfileField label="Commune" value={profile?.commune || 'Aucune donnée'} isLocked />
                  <ProfileField label="Agence" value={profile?.agence || 'Aucune donnée'} isLocked />
                  <ProfileField label="Siège" value={profile?.siege || 'Aucune donnée'} isLocked />
                  <div className="flex items-center justify-between p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                    <span className="text-[13px] font-medium text-slate-500">Statut</span>
                    <div className="px-3 py-1 bg-[#DCFCE7] text-[#16A34A] rounded-full text-[11px] font-bold flex items-center gap-2 border border-[#BBF7D0]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse"></span>
                      {profile?.status || 'Actif'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-8 flex flex-col gap-8">
                <h2 className="text-[18px] font-bold text-slate-800">Informations fiscales et sociales</h2>
                <div className="flex flex-col gap-2.5">
                  <ProfileField label="N° CNSS" value={profile?.numeroCNSS || 'Aucune donnée'} isLocked />
                  <ProfileField label="N° CNSS employeur" value={profile?.numeroCNSSEmployeur || 'Aucune donnée'} isLocked />
                  <ProfileField label="N° CNAMGS" value={profile?.numeroCNAMGS || 'Aucune donnée'} isLocked />
                  <ProfileField label="N° IFU" value={profile?.numeroIFU || 'Aucune donnée'} isLocked />
                  <ProfileField label="Nombre de parts fiscales" value={profile?.nombrePartsFiscales || 'Aucune donnée'} isLocked />
                  <ProfileField label="Heure légale de travail" value={profile?.heureLegaleTravail || 'Aucune donnée'} isLocked />
                  <ProfileField label="Situation fiscale" value={profile?.situationFiscale || 'Aucune donnée'} isLocked />
                </div>
              </div>
            </>
          )}

          {activeTab === 'Coordonnées bancaires' && (
            <div className="flex flex-col gap-6">
              <div className="bg-[#FFF7ED] border border-[#FFEDD5] rounded-2xl p-8 flex gap-6">
                <div className="w-12 h-12 bg-white rounded-2xl border border-[#FED7AA] flex items-center justify-center shrink-0 shadow-sm">
                  <ShieldAlert size={24} className="text-[#F97316]" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-[16px] font-bold text-[#9A3412]">Modification soumise au RH</h3>
                  <p className="text-[14px] font-medium text-[#C2410C] leading-relaxed max-w-2xl">
                    Toute modification des coordonnées bancaires doit être validée par le RH avant d&apos;être prise en compte.<br/>
                    Une demande de modification sera soumise à votre correspondant RH.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-8 flex flex-col gap-8">
                <div className="flex items-center justify-between border-b border-slate-50 pb-6">
                  <h2 className="text-[18px] font-bold text-slate-800">Compte bancaire</h2>
                  <button onClick={() => {
                    setIntegrationToast(true);
                    setTimeout(() => setIntegrationToast(false), 3000);
                  }} className="flex items-center gap-2 px-6 py-3 bg-[#173F7A] text-white rounded-xl text-[14px] font-bold shadow-lg hover:bg-[#1e4b8f] transition-all">
                    <CreditCard size={18} /> Demander modification
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-5 bg-slate-50/30">
                    <span className="text-[14px] font-medium text-slate-400">Banque</span>
                    <p className="text-[14px] font-bold text-slate-800">{formData.banque || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-5 bg-slate-50/30">
                    <span className="text-[14px] font-medium text-slate-400">N° de compte</span>
                    <p className="text-[14px] font-bold text-slate-800">{formData.numeroCompte || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-5 bg-slate-50/30">
                    <span className="text-[14px] font-medium text-slate-400">IBAN / RIB</span>
                    <p className="text-[14px] font-bold text-slate-800">{formData.iban || formData.rib || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-5 bg-slate-50/30">
                    <span className="text-[14px] font-medium text-slate-400">Agence</span>
                    <p className="text-[14px] font-bold text-slate-800">{formData.agenceBancaire || 'Aucune donnée'}</p>
                  </div>
                  <div className="flex justify-between items-center border border-slate-50 rounded-xl p-5 bg-slate-50/30">
                    <span className="text-[14px] font-medium text-slate-400">Mode de versement</span>
                    <p className="text-[14px] font-bold text-slate-800">{formData.modePaiement || 'Aucune donnée'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* {activeTab === 'Documents' && (
            <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-8 flex flex-col gap-8">
              <h2 className="text-[18px] font-bold text-slate-800">Mes documents officiels</h2>
              <div className="flex flex-col gap-3">
                <DocumentRow title="Carte Nationale d'identité" subtitle="Expire le 14/08/2028" />
                <DocumentRow title="Contrat de travail" subtitle="CDI · Signé le 02/06/2010" />
              </div>
            </div>
          )} */}

          <div className="flex justify-end pt-4">
            <button 
              disabled={isLoading || !isEditing || !isDirty}
              onClick={async () => {
                try {
                  await updateProfile({
                    telephone: formData.telPrincipal || '',
                    adresse: formData.adresse || '',
                    ville: formData.ville || '',
                  });
                  setToast("Profil mis à jour avec succès !");
                  setIsEditing(false);
                  setIsDirty(false);
                  setTimeout(() => setToast(null), 3000);
                } catch {}
              }}
              className={`flex items-center gap-2.5 px-10 py-4 text-white rounded-lg text-[15px] font-bold transition-all shadow-lg ${
                !isEditing || !isDirty ? 'bg-slate-300 cursor-not-allowed' : 'bg-[#173F7A] hover:bg-[#11274c]'
              }`}
            >
              {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              {isLoading ? 'Enregistrement...' : 'Sauvegarder'}
            </button>
          </div>
        </div>
      </div>

      {/* Global Toasts */}
      {(integrationToast || toast) && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300 w-max max-w-[90vw]">
          <div className={cn(
            "w-2 h-2 rounded-full animate-pulse shrink-0",
            integrationToast ? "bg-orange-400" : "bg-green-400"
          )}></div>
          <span className="text-[14px] font-bold tracking-tight">
            {integrationToast ? "En cours d'intégration" : toast}
          </span>
        </div>
      )}
    </div>
  );
}
