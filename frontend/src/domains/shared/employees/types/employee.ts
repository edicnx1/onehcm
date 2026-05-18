export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  hireDate: string;
  avatar?: string;
  status: 'active' | 'inactive' | 'on-leave';
}

export type CreateEmployeeDTO = Omit<Employee, 'id'>;
export type UpdateEmployeeDTO = Partial<CreateEmployeeDTO>;
