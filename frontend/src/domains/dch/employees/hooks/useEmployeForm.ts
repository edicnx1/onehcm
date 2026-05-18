'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import toast from 'react-hot-toast';

import { axiosInstance } from '@/domains/shared/api/generated/custom-axios';
import {
  EMPLOYE_FORM_TABS,
  INITIAL_EMPLOYE_FORM,
  toCreateUserRequest,
  type EmployeFormData,
  type EmployeFormTab,
} from '../types/employe-form.types';

export function useEmployeForm() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EmployeFormTab>(EMPLOYE_FORM_TABS[0]);
  const [form, setForm] = useState<EmployeFormData>(INITIAL_EMPLOYE_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (key: keyof EmployeFormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const currentTabIndex = EMPLOYE_FORM_TABS.indexOf(activeTab);
  const isFirstTab = currentTabIndex === 0;
  const isLastTab = currentTabIndex === EMPLOYE_FORM_TABS.length - 1;

  const goNext = () => {
    if (!isLastTab) setActiveTab(EMPLOYE_FORM_TABS[currentTabIndex + 1]);
  };

  const goPrev = () => {
    if (!isFirstTab) setActiveTab(EMPLOYE_FORM_TABS[currentTabIndex - 1]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const toastId = toast.loading("Création de l'employé…");
    try {
      await axiosInstance.post('/v1/employees', toCreateUserRequest(form));
      toast.success('Employé créé avec succès.', { id: toastId });
      router.push('/admin/dch/employes/emplois');
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        toast.dismiss(toastId);
        router.push('/login');
        return;
      }
      toast.error(
        axios.isAxiosError(err) && err.response?.status === 422
          ? 'Données invalides. Vérifiez le formulaire.'
          : 'Erreur lors de la création.',
        { id: toastId }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => router.push('/admin/dch/employes/emplois');

  return {
    form, activeTab, tabs: EMPLOYE_FORM_TABS,
    isSubmitting, isFirstTab, isLastTab, currentTabIndex,
    setActiveTab, handleChange, handleSubmit, handleCancel, goNext, goPrev,
  };
}
