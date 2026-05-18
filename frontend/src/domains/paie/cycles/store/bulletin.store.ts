import { PreBulletin } from '@/domains/paie/cycles/types/payroll';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Store pour la gestion des pré-bulletins et signatures
 */
interface BulletinState {
  bulletins: PreBulletin[];
  setBulletins: (bulletins: PreBulletin[]) => void;
  addBulletin: (bulletin: PreBulletin) => void;
  approveBulletin: (bulletinId: string, validatedBy: string) => void;
  rejectBulletin: (bulletinId: string, reason: string) => void;
  getBulletinsByEmployeeAndCycle: (
    employeeId: string,
    cycleId: string
  ) => PreBulletin | undefined;
}

export const useBulletinStore = create<BulletinState>()(
  persist(
    (set, get) => ({
      bulletins: [],
      setBulletins: (bulletins) => set({ bulletins }),
      addBulletin: (bulletin) =>
        set((state) => ({
          bulletins: [...state.bulletins, bulletin],
        })),
      approveBulletin: (bulletinId, validatedBy) =>
        set((state) => ({
          bulletins: state.bulletins.map((b) =>
            b.id === bulletinId
              ? {
                  ...b,
                  validatedBy,
                  validatedAt: new Date(),
                }
              : b
          ),
        })),
      rejectBulletin: (bulletinId, reason) =>
        set((state) => ({
          bulletins: state.bulletins.map((b) =>
            b.id === bulletinId
              ? {
                  ...b,
                  rejectionReason: reason,
                }
              : b
          ),
        })),
      getBulletinsByEmployeeAndCycle: (employeeId, cycleId) => {
        const state = get();
        return state.bulletins.find(
          (b: PreBulletin) =>
            b.employeeId === employeeId && b.cycleId === cycleId
        );
      },
    }),
    {
      name: 'bulletin-store',
    }
  )
);
