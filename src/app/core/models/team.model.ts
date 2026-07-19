import { AppUser } from './user.model';
import { Department } from '../../modules/organizations/departments/department.model';

export interface Team {
  _id: string;
  teamName: string;
  department: Department | string;
  teamLead: AppUser | string;
  members: AppUser[] | string[];
  organizationId?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTeamDto {
  teamName: string;
  department: string;
  teamLead: string;
  members: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
