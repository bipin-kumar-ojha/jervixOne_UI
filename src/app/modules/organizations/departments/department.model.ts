export interface Department {
  _id: string;
  name: string;
  description?: string;
  employeeCount?: number;
  status?: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}