'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/* La création d'employé est désormais gérée via le modal sur la page liste. */
export default function CreerEmployePage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/dch/employes/emplois');
  }, [router]);
  return null;
}
