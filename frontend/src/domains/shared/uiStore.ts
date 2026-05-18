import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ActiveSpace = 'admin' | 'employee';

interface UiState {
  isSidebarOpen: boolean;
  activeSpace: ActiveSpace;
  toggleSidebar: () => void;
  setSidebarOpen: (isOpen: boolean) => void;
  setActiveSpace: (space: ActiveSpace) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      isSidebarOpen: true,
      activeSpace: 'admin',
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
      setActiveSpace: (space) => set({ activeSpace: space }),
    }),
    { name: 'ui-store' }
  )
);
