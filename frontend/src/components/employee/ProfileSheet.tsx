'use client';

import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import Image from 'next/image';
import { 
  Briefcase, 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  Pencil, 
  Calendar, 
  Users, 
  Camera, 
  Hash
} from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import ProfileItem from '@/domains/employee/profile/components/ProfileItem';
import { useEmployeeProfile } from '@/domains/employee/profile/hooks/useEmployeeProfile';

interface ProfileSheetProps {
  children: React.ReactNode;
}

export function ProfileSheet({ children }: ProfileSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { profile, isLoading, error } = useEmployeeProfile();

  const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : 'Profil employé';
  const isValidAvatarUrl = (url?: string | null) =>
    !!url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/'));

  const avatarUrl = isValidAvatarUrl(profile?.avatar)
    ? profile!.avatar!
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=1a3a6b&color=fff&size=150`;

  const profileValue = (value: string | null | undefined) => value || 'Non renseigné';
  const formattedHireDate = profile?.dateEmbauche
    ? new Date(profile.dateEmbauche).toLocaleDateString('fr-FR')
    : 'Non renseignée';

  // Sync state with sheet internal state to ensure cleanup
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
  };

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild onClick={() => setIsOpen(true)}>
        {children}
      </SheetTrigger>
      <SheetContent 
        side="bottom" 
        showCloseButton={false}
        className="p-0 border-none bg-transparent shadow-none w-full max-w-lg mx-auto outline-none focus:ring-0 h-auto overflow-visible"
      >
        <SheetTitle className="sr-only">Profil de Julienne Ntsame</SheetTitle>
        <SheetDescription className="sr-only">Détails du profil employé et informations personnelles</SheetDescription>
        
        <AnimatePresence mode="wait">
          {isOpen && (
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ 
                type: "spring", 
                damping: 25, 
                stiffness: 300,
                mass: 0.8
              }}
              className="relative w-full bg-white shadow-2xl outline-none focus:ring-0 rounded-t-[32px] overflow-hidden"
            >
              <div className="flex flex-col px-6 py-6 bg-white">
                {isLoading ? (
                  <div className="py-20 text-center text-sm text-slate-600">
                    Chargement du profil...
                  </div>
                ) : error ? (
                  <div className="rounded-3xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-700">
                    Impossible de charger le profil.
                  </div>
                ) : (
                  <>
                    {/* Profile Top Section */}
                    <div className="flex items-center gap-5 mb-5">
                      <div className="relative">
                        <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-slate-100 shadow-sm">
                          <Image 
                            src={avatarUrl}
                            alt={fullName}
                            width={150}
                            height={150}
                            className="w-full h-full object-cover"
                            onError={(event) => {
                              const target = event.target as HTMLImageElement;
                              target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=1a3a6b&color=fff&size=150`;
                            }}
                          />
                        </div>
                        <div className="absolute -bottom-1 -left-1 w-6 h-6 bg-[#173F7A] rounded-full flex items-center justify-center border-2 border-white">
                          <Camera size={10} className="text-white" />
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#173F7A] rounded-full flex items-center justify-center border-2 border-white">
                          <Pencil size={10} className="text-white" />
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <h2 className="text-lg font-bold text-slate-900 leading-tight tracking-tight">{fullName}</h2>
                        <p className="text-[12px] text-slate-400 font-medium">{profile?.email ?? 'Non renseigné'}</p>
                        <p className="text-[12px] text-slate-600 font-medium mt-0.5 whitespace-nowrap">
                          {profileValue(profile?.poste)} - <span className="text-[#173F7A] font-bold">{profileValue(profile?.agence)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end -mt-2 pr-2 mb-4">
                      <Link 
                        href="/employee/profile/edit"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-1 px-3 py-1 bg-slate-100 rounded-lg text-slate-700 text-[11px] font-bold hover:bg-slate-200 transition-colors"
                      >
                        <Pencil size={12} />
                        Modifier
                      </Link>
                    </div>

                    <div className="space-y-5">
                      <div className="space-y-3">
                        <h3 className="text-base font-bold text-slate-900">Fiche employé</h3>
                        <div className="space-y-2.5 pl-1">
                          <ProfileItem icon={<Hash size={14} />} label="Matricule" value={profileValue(profile?.matricule)} />
                          <ProfileItem icon={<Briefcase size={14} />} label="Poste" value={profileValue(profile?.poste)} />
                          <ProfileItem icon={<Building2 size={14} />} label="Agence" value={profileValue(profile?.agence)} />
                          <ProfileItem icon={<Calendar size={14} />} label="Date d'embauche" value={formattedHireDate} />
                          <ProfileItem icon={<Users size={14} />} label="Situation familiale" value={profileValue(profile?.situationMatrimoniale)} />
                        </div>
                      </div>

                      <div className="space-y-3 pt-1">
                        <h3 className="text-base font-bold text-slate-900">Information personnelle</h3>
                        <div className="space-y-2.5 pl-1">
                          <ProfileItem icon={<MapPin size={14} />} label="Adresse" value={profileValue(profile?.adresse)} />
                          <ProfileItem icon={<Phone size={14} />} label="Téléphone" value={profileValue(profile?.telephone)} />
                          <ProfileItem icon={<Mail size={14} />} label="E-mail" value={profileValue(profile?.email)} />
                        </div>
                      </div>
                    </div>
                  </>
                )}
                <div className="h-6" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SheetContent>
    </Sheet>
  );
}
