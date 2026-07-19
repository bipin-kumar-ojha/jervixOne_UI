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

  const parsedUser = JSON.parse(user);
  const role = parsedUser.role;

  if (!role) return false;

  // ✅ Super Admin / System Role
  if (role.isSystem) return true;

  return role.permissions?.includes(permission);
}
}