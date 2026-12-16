export type EmployeeStatus = 'active' | 'inactive';
export type SalaryStatus = 'not_assigned' | 'active' | 'on_hold';

export interface EmployeeReference {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
}

export interface Employee {
  _id: string;
  name: string;
  personalEmail: string;
  officialEmail: string;
  phone?: string;
  dob: string;
  gender: 'male' | 'female' | 'other' | string;
  maritalStatus?: 'single' | 'married' | 'divorced' | 'widowed' | string;
  nationality?: string;
  permanentAddress: string;
  currentAddress?: string;
  pan: string;
  aadhaar: string;
  passport?: string;
  drivingLicense?: string;
  uan?: string;
  employeeId: string;
  department?: EmployeeReference | string | null;
  designation?: EmployeeReference | string | null;
  manager?: EmployeeReference | string | null;
  role?: EmployeeReference | string | null;
  workLocationId?: EmployeeReference | string | null;
  dateOfJoining: string;
  employmentType: 'full-time' | 'part-time' | 'contract' | 'intern' | string;
  probationPeriod?: number;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  branchName?: string;
  highestQualification?: string;
  university?: string;
  yearOfPassing?: number;
  certifications?: string[];
  previousCompany?: string;
  previousDesignation?: string;
  previousDuration?: string;
  lastDrawnSalary?: number;
  reasonForLeaving?: string;
  emergencyContactName?: string;
  emergencyRelationship?: string;
  emergencyPhone?: string;
  emergencyAddress?: string;
  pfDeclaration?: boolean;
  esiForm?: boolean;
  professionalTax?: boolean;
  nomineeDetails?: unknown;
  profileImage?: { url: string; public_id?: string } | string | null;
  status?: EmployeeStatus | string;
  payrollEligible?: boolean;
  salaryStatus?: SalaryStatus;
  currentSalaryStructureId?: string | null;
}

export interface EmployeeListQuery {
  search?: string;
  department?: string;
  designation?: string;
  manager?: string;
  employmentType?: string;
  status?: string;
  salaryStatus?: SalaryStatus | '';
  payrollEligible?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'name' | 'employeeId' | 'dateOfJoining' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface EmployeePagination { page: number; limit: number; total: number; pages: number }
export interface EmployeeListResult { employees: Employee[]; pagination?: EmployeePagination }
