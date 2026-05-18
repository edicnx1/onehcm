'use client';

import { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  Users, 
  Camera, 
  Hash,
  ArrowLeft,
  AlertCircle,
  Loader2,
  CheckCircle
} from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEmployeeProfile } from '@/domains/employee/profile/hooks/useEmployeeProfile';
import EditItem from '@/domains/employee/profile/components/EditItem';

export default function EditProfilePage() {
  const router = useRouter();
  const { profile, isLoading, error, updateProfile: updateProfileData, clearError } = useEmployeeProfile();
  
  // États pour l'édition
  const [editingTelephone, setEditingTelephone] = useState(false);
  const [editingAdresse, setEditingAdresse] = useState(false);
  const [editingVille, setEditingVille] = useState(false);
  
  const [telephone, setTelephone] = useState('');
  const [adresse, setAdresse] = useState('');
  const [ville, setVille] = useState('');
  
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Initialiser les valeurs éditables quand le profil se charge
  useEffect(() => {
    if (profile) {
      setTelephone(profile.telephone || '');
      setAdresse(profile.adresse || '');
      setVille(profile.ville || '');
    }
  }, [profile]);

  // Générer l'URL de l'avatar
  const getAvatarUrl = () => {
    if (profile?.avatar) {
      return profile.avatar;
    }
    const fullName = profile ? `${profile.firstName} ${profile.lastName}` : 'Avatar';
    return fullName
      ? `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=cbd5e1&color=fff&size=150`
      : 'https://ui-avatars.com/api/?name=Avatar&background=cbd5e1&color=fff&size=150';
  };

  const fullName = profile ? `${profile.firstName} ${profile.lastName}` : 'Chargement...';

  /**
   * Gère la sauvegarde des modifications
   */
  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    
    try {
      await updateProfileData({
        telephone: telephone || null,
        adresse: adresse || null,
        ville: ville || null,
      });
      
      setSaveSuccess(true);
      // Réinitialiser le message de succès après 3 secondes
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Erreur lors de la sauvegarde:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-screen bg-white items-center justify-center gap-4">
        <Loader2 size={32} className="text-slate-400 animate-spin" />
        <p className="text-sm text-slate-600">Chargement de votre profil...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col h-screen bg-white items-center justify-center gap-4">
        <AlertCircle size={32} className="text-red-600" />
        <p className="text-sm text-red-600">Impossible de charger le profil</p>
        <button 
          onClick={() => router.back()}
          className="text-sm text-blue-600 hover:text-blue-800 underline"
        >
          Retour
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white overflow-hidden">
      {/* Header with Back Button */}
      <div className="px-5 py-4 flex items-center gap-2 border-b border-slate-50">
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft size={18} />
          <span className="text-sm font-medium">Retour</span>
        </button>
      </div>

      <div className="flex-grow overflow-y-auto px-5 py-4 no-scrollbar">
        {/* Erreur affichage */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <AlertCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-red-900">{error}</p>
              <button 
                onClick={clearError}
                className="text-xs text-red-700 hover:text-red-800 mt-1 underline"
              >
                Fermer
              </button>
            </div>
          </div>
        )}

        {/* Succès affichage */}
        {saveSuccess && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
            <CheckCircle size={16} className="text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-green-900">Profil mis à jour avec succès!</p>
          </div>
        )}

        {/* Profile Top Section */}
        <div className="flex items-center gap-4 mb-4">
          <div className="relative">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-slate-100 shadow-sm bg-slate-200">
              <Image 
                src={getAvatarUrl()} 
                alt={fullName} 
                width={150}
                height={150}
                className="w-full h-full object-cover opacity-80"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  const encodedName = encodeURIComponent(fullName);
                  target.src = `https://ui-avatars.com/api/?name=${encodedName}&background=cbd5e1&color=fff&size=150`;
                }}
              />
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#173F7A] rounded-full flex items-center justify-center border-2 border-white hover:bg-[#102a52] transition-colors cursor-pointer">
              <Camera size={10} className="text-white" />
            </div>
          </div>

          <div className="flex flex-col">
            <h2 className="text-lg font-bold text-slate-900 leading-tight">{fullName}</h2>
            <p className="text-[12px] text-slate-400 font-medium">{profile.email}</p>
            <p className="text-[12px] text-slate-600 font-medium mt-0.5">
              {profile.poste} - <span className="text-[#173F7A] font-bold">{profile.agence}</span>
            </p>
          </div>
        </div>

        {/* Centered Underlined Title */}
        <div className="flex justify-center mb-6">
          <h3 className="text-[13px] font-black text-slate-900 border-b-2 border-slate-900 pb-0.5 uppercase tracking-wide">
            Modifier Mon profil
          </h3>
        </div>

        {/* Fiche employé Section */}
        <div className="space-y-4">
          <div className="space-y-2.5">
            <h3 className="text-base font-black text-slate-900">Fiche employé</h3>
            <div className="space-y-2.5 pl-1">
              <EditItem 
                icon={<Hash size={16} strokeWidth={1.5} />} 
                label="Matricule" 
                value={profile.matricule || 'Non disponible'} 
                editable={false}
              />
              <EditItem 
                icon={<Briefcase size={16} strokeWidth={1.5} />} 
                label="Poste" 
                value={profile.poste || 'Non disponible'} 
                editable={false}
              />
              <EditItem 
                icon={<Building2 size={16} strokeWidth={1.5} />} 
                label="Agence" 
                value={profile.agence || 'Non disponible'} 
                editable={false}
              />
              <EditItem 
                icon={<Calendar size={16} strokeWidth={1.5} />} 
                label="Date d'embauche" 
                value={profile.dateEmbauche ? new Date(profile.dateEmbauche).toLocaleDateString('fr-FR') : 'Non disponible'} 
                editable={false}
              />
              <EditItem 
                icon={<Users size={16} strokeWidth={1.5} />} 
                label="Situation familiale"
                value={profile.situationMatrimoniale || 'Non disponible'}
                editable={false}
              />
            </div>
          </div>

          {/* Information personnelle Section */}
          <div className="space-y-2.5 pt-1">
            <h3 className="text-base font-black text-slate-900">Information personnelle</h3>
            <div className="space-y-2.5 pl-1">
              {/* Adresse - Éditable */}
              {editingAdresse ? (
                <div className="flex items-center gap-3">
                  <MapPin size={16} strokeWidth={1.5} className="text-slate-600 flex-shrink-0" />
                  <input
                    type="text"
                    value={adresse}
                    onChange={(e) => setAdresse(e.target.value)}
                    placeholder="Entrez votre adresse"
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#173F7A]"
                    disabled={isSaving}
                  />
                  <button
                    onClick={() => setEditingAdresse(false)}
                    className="text-xs text-slate-500 hover:text-slate-700"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <EditItem 
                  icon={<MapPin size={16} strokeWidth={1.5} />} 
                  label="Adresse" 
                  value={adresse || 'Non renseignée'}
                  editable
                  onEdit={() => setEditingAdresse(true)}
                />
              )}

              {/* Téléphone - Éditable */}
              {editingTelephone ? (
                <div className="flex items-center gap-3">
                  <Phone size={16} strokeWidth={1.5} className="text-slate-600 flex-shrink-0" />
                  <input
                    type="tel"
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    placeholder="Entrez votre téléphone"
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#173F7A]"
                    disabled={isSaving}
                  />
                  <button
                    onClick={() => setEditingTelephone(false)}
                    className="text-xs text-slate-500 hover:text-slate-700"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <EditItem 
                  icon={<Phone size={16} strokeWidth={1.5} />} 
                  label="Téléphone" 
                  value={telephone || 'Non renseigné'}
                  editable
                  onEdit={() => setEditingTelephone(true)}
                />
              )}

              {/* Ville - Éditable */}
              {editingVille ? (
                <div className="flex items-center gap-3">
                  <Mail size={16} strokeWidth={1.5} className="text-slate-600 flex-shrink-0" />
                  <input
                    type="text"
                    value={ville}
                    onChange={(e) => setVille(e.target.value)}
                    placeholder="Entrez votre ville"
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#173F7A]"
                    disabled={isSaving}
                  />
                  <button
                    onClick={() => setEditingVille(false)}
                    className="text-xs text-slate-500 hover:text-slate-700"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <EditItem 
                  icon={<Mail size={16} strokeWidth={1.5} />} 
                  label="Ville" 
                  value={ville || 'Non renseignée'}
                  editable
                  onEdit={() => setEditingVille(true)}
                />
              )}

              {/* Email - Non éditable */}
              <EditItem 
                icon={<Mail size={16} strokeWidth={1.5} />} 
                label="E-mail" 
                value={profile.email} 
                editable={false}
              />
            </div>
          </div>
        </div>
        
        {/* Save Button */}
        <div className="mt-16 mb-12">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="w-full py-3.5 bg-[#173F7A] text-white rounded-xl font-bold text-base shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Enregistrement...
              </>
            ) : (
              'Sauvegarder'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
