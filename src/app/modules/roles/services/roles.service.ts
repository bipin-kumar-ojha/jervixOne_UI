import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { ApiService } from '../../../core/services/api.service';
import { ApiResponse } from '../../../core/models/user.model';
import { CreateRoleDto, Role } from '../../../core/models/roles.model';

@Injectable({
  providedIn: 'root',
})
export class RolesService {

  private endpoint = 'roles';
  private permissionEndpoint = 'permissions';

  constructor(private apiService: ApiService) {}

  private normalizeRole(role: Role): Role {
    return {
      ...role,
      _id: role._id || role.id || '',
    };
  }

  createRole(data: CreateRoleDto): Observable<ApiResponse<Role>> {
    return this.apiService.post<ApiResponse<Role>>(
      this.endpoint,
      data
    ).pipe(
      map((res) => ({
        ...res,
        data: res.data ? this.normalizeRole(res.data) : res.data,
      }))
    );
  }

  getRoles(): Observable<ApiResponse<Role[]>> {
    return this.apiService.get<ApiResponse<Role[]>>(
      this.endpoint
    ).pipe(
      map((res) => ({
        ...res,
        data: (res.data || []).map((role) => this.normalizeRole(role)),
      }))
    );
  }

  getRoleById(id: string): Observable<ApiResponse<Role>> {
    return this.apiService.get<ApiResponse<Role>>(
      `${this.endpoint}/${id}`
    ).pipe(
      map((res) => ({
        ...res,
        data: res.data ? this.normalizeRole(res.data) : res.data,
      }))
    );
  }

  updateRole(
    id: string,
    data: Partial<Role>
  ): Observable<ApiResponse<Role>> {
    return this.apiService.put<ApiResponse<Role>>(
      `${this.endpoint}/${id}`,
      data
    ).pipe(
      map((res) => ({
        ...res,
        data: res.data ? this.normalizeRole(res.data) : res.data,
      }))
    );
  }

  deleteRole(id: string): Observable<ApiResponse<null>> {
    return this.apiService.delete<ApiResponse<null>>(
      `${this.endpoint}/${id}`
    );
  }

  // =========================
  // PERMISSION APIs
  // =========================

  getPermissions(): Observable<ApiResponse<any[]>> {
    return this.apiService.get<ApiResponse<any[]>>(
      this.permissionEndpoint
    );
  }
}
