import { useEmployeeStore } from '@/domains/shared/employees/store/employeeStore';
import {
  CreateEmployeeDTO,
  Employee,
} from '@/domains/shared/employees/types/employee';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Mock API functions (replace with actual API calls)
const fetchEmployees = async (): Promise<Employee[]> => {
  // Simulate API call
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Return mock data
  return [
    {
      id: '1',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@company.com',
      phone: '+1 234 567 890',
      department: 'Engineering',
      position: 'Senior Developer',
      hireDate: '2023-01-15',
      status: 'active',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
    },
    {
      id: '2',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@company.com',
      phone: '+1 234 567 891',
      department: 'Marketing',
      position: 'Marketing Manager',
      hireDate: '2023-03-20',
      status: 'active',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane',
    },
    {
      id: '3',
      firstName: 'Mike',
      lastName: 'Johnson',
      email: 'mike.johnson@company.com',
      phone: '+1 234 567 892',
      department: 'Engineering',
      position: 'Frontend Developer',
      hireDate: '2023-06-10',
      status: 'on-leave',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike',
    },
  ];
};

const createEmployee = async (
  employee: CreateEmployeeDTO
): Promise<Employee> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return {
    id: Math.random().toString(36).substr(2, 9),
    ...employee,
  };
};

export function useEmployees() {
  const queryClient = useQueryClient();
  const { setEmployees, addEmployee, filters } = useEmployeeStore();

  const query = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const data = await fetchEmployees();
      setEmployees(data);
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: createEmployee,
    onSuccess: (newEmployee) => {
      addEmployee(newEmployee);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });

  // Filter employees based on store filters
  const filteredEmployees = query.data?.filter((employee) => {
    if (
      filters.department !== 'all' &&
      employee.department !== filters.department
    ) {
      return false;
    }
    if (filters.status !== 'all' && employee.status !== filters.status) {
      return false;
    }
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return (
        employee.firstName.toLowerCase().includes(searchLower) ||
        employee.lastName.toLowerCase().includes(searchLower) ||
        employee.email.toLowerCase().includes(searchLower) ||
        employee.department.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  return {
    ...query,
    filteredEmployees,
    createEmployee: createMutation.mutate,
    isCreating: createMutation.isPending,
  };
}
