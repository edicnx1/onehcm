'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import { getAdminSirhConfigurationEntreprise } from '@/domains/shared/api/generated/sirh/admin-sirh-configuration-entreprise/admin-sirh-configuration-entreprise';
import { useAuthStore } from '@/domains/shared/auth/store/authStore';
import {
  INITIAL_ENTREPRISE_FORM,
  fromApiProfile,
  toCreateRequest,
  type CompanyProfile,
  type EntrepriseFormData,
} from '../types/entreprise.types';

const api = getAdminSirhConfigurationEntreprise(axiosInstance);

interface UseEntrepriseFormOptions {
  mode?: 'create' | 'edit';
  initialData?: CompanyProfile;
}

export function useEntrepriseForm(options: UseEntrepriseFormOptions = {}) {
  const { mode = 'create', initialData } = options;
  const router = useRouter();
  const { logout } = useAuthStore();

  const [form, setForm] = useState<EntrepriseFormData>(
    initialData ? fromApiProfile(initialData) : INITIAL_ENTREPRISE_FORM
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (key: keyof EntrepriseFormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const toastId = toast.loading(
      mode === 'create' ? 'Création en cours…' : 'Mise à jour en cours…'
    );

    try {
      if (mode === 'create') {
        await api.postV1Company(toCreateRequest(form));
        toast.success('Profil entreprise créé avec succès.', { id: toastId });
      } else if (initialData) {
        await api.putV1CompanyId(Number(initialData.id), toCreateRequest(form));
        toast.success('Profil entreprise mis à jour.', { id: toastId });
      }
      router.push('/admin/paie/administration/configuration/entreprises');
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        toast.dismiss(toastId);
        logout();
        router.push('/login');
        return;
      }
      toast.error(
        mode === 'create'
          ? 'Erreur lors de la création du profil.'
          : 'Erreur lors de la mise à jour.',
        { id: toastId }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => setForm(INITIAL_ENTREPRISE_FORM);

  return {
    form,
    isSubmitting,
    handleChange,
    handleSubmit,
    resetForm,
  };
}
