import { Employee } from '@/domains/shared/employees/types/employee';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface EmployeeState {
  employees: Employee[];
  selectedEmployee: Employee | null;
  filters: {
    department: string;
    status: string;
    search: string;
  };
  setEmployees: (employees: Employee[]) => void;
  addEmployee: (employee: Employee) => void;
  updateEmployee: (id: string, employee: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;
  setSelectedEmployee: (employee: Employee | null) => void;
  setFilters: (filters: Partial<EmployeeState['filters']>) => void;
}

export const useEmployeeStore = create<EmployeeState>()(
  persist(
    (set) => ({
      employees: [],
      selectedEmployee: null,
      filters: {
        department: 'all',
        status: 'all',
        search: '',
      },
      setEmployees: (employees) => set({ employees }),
      addEmployee: (employee) =>
        set((state) => ({
          employees: [...state.employees, employee],
        })),
      updateEmployee: (id, updatedEmployee) =>
        set((state) => ({
          employees: state.employees.map((emp) =>
            emp.id === id ? { ...emp, ...updatedEmployee } : emp
          ),
        })),
      deleteEmployee: (id) =>
        set((state) => ({
          employees: state.employees.filter((emp) => emp.id !== id),
        })),
      setSelectedEmployee: (employee) => set({ selectedEmployee: employee }),
      setFilters: (newFilters) =>
        set((state) => ({
          filters: { ...state.filters, ...newFilters },
        })),
    }),
    {
      name: 'employee-storage',
    }
  )
);
