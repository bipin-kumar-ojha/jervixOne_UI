import { inject, Injectable } from "@angular/core";
import { ApiService } from "./api.service";
import { ApiResponse } from "../models/user.model";
import { Role } from "../models/roles.model";

@Injectable({ providedIn: 'root' })
export class PermissionService {

  private apiService = inject(ApiService);

  getPermissions() {
    return this.apiService.get<ApiResponse<any[]>>('permissions');
  }
  
  has(permission: string): boolean {
    const user = localStorage.getItem('user');
    if (!user) return false;

    try {
      const parsedUser = JSON.parse(user);
      const role = parsedUser.role;

      if (!role || typeof role === 'string') return false;

      const normalizedRoleName = String(role.name || '')
        .replace(/[\s_-]/g, '')
        .toLowerCase();

      // Super Admin is organization-wide even when older login responses omit
      // the isSystem flag. Other roles continue to use their assigned permissions.
      if (role.isSystem || normalizedRoleName === 'superadmin') return true;

      return Array.isArray(role.permissions) && role.permissions.includes(permission);
    } catch {
      return false;
    }
  }
}
