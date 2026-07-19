export interface Designation {
  _id: string;
  name: string;
  description?: string;
  level?: 
  | 'Co-Founder'
  | 'Founder'
  | 'Junior'
  | 'Mid'
  | 'Senior'
  | 'Lead'
  | 'Manager'
  | 'Director'
  | 'VP'
  | 'C-Level';
  // department?: string;
  salaryMin?: number;
  salaryMax?: number;
  employeeCount?: number;
  filledPositions?: number;
  status?: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}

