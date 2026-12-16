import { Role } from "./roles.model";

export interface AppUser {
  _id: string;
  name: string;
  email: string;
  mobile?: string;
  role: Role;
  organizationId?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;

  // ✅ ADD THIS
  organization?: {
    id: string;
    name: string;
    orgCode: string;
    plan: string;
    subscriptionStatus: 'active' | 'inactive' | 'expired';
  } | null;
}

export interface CreateUserDto {
  name: string;
  email: string;
  password: string;
  role: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

// ── NEW: Org Registration ──────────────────────
export interface RegisterOrgRequest {
  orgName: string;
  adminName: string;
  adminEmail: string;
  adminMobile: string;
  adminPassword: string;
}

export interface RegisterOrgResponse {
  success: boolean;
  message: string;
  data: {
    organization: {
      id: string;
      name: string;
      orgCode: string;
      subscriptionStatus: 'active' | 'inactive';
    };
    admin: {
      id: string;
      name: string;
      email: string;
      mobile?: string;
    };
    activationCode: string;
  };
}

export interface ActivateOrgRequest {
  code: string;
}

export interface ActivateOrgResponse {
  success: boolean;
  message: string;
  data: {
    organization: {
      id: string;
      name: string;
      plan: string;
      subscriptionStatus: string;
      expiresAt: string;
    };
  };
}