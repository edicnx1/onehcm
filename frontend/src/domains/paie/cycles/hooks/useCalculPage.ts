import { useState } from 'react';
import type { CalculStatus } from '../types/calcul-page.types';

export function useCalculPage() {
  const [status, setStatus] = useState<CalculStatus>('incomplete');
  const [isSimulating, setIsSimulating] = useState(false);

  const advanceStatus = () => {
    if (status === 'incomplete') {
      setStatus('ready');
    } else if (status === 'ready') {
      setStatus('calculating');
      setTimeout(() => setStatus('success'), 2000);
    }
  };

  const toggleSimulation = () => {
    setIsSimulating((prev) => !prev);
  };

  return {
    status,
    isSimulating,
    advanceStatus,
    toggleSimulation,
  };
}
