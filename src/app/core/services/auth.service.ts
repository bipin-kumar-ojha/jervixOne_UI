import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { Observable, tap } from 'rxjs';
import { ModuleService } from './module.service';
import {
  AppUser,
  RegisterOrgRequest,
  RegisterOrgResponse,
  ActivateOrgRequest,
  ActivateOrgResponse,
} from '../models/user.model';

interface LoginResponse {
  success: boolean;
  accessToken?: string;
  refreshToken?: string;
  token?: string;
  user?: AppUser;
  data?: {
    accessToken?: string;
    refreshToken?: string;
    token?: string;
    user?: AppUser;
    [key: string]: any;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiService = inject(ApiService);
  private moduleService = inject(ModuleService);

  login(email: string, password: string): Observable<LoginResponse> {
    return this.apiService.post<LoginResponse>('auth/login', { email, password }).pipe(
      tap((res) => {
        const token = res.accessToken || res.token || res.data?.accessToken || res.data?.token || '';
        const refreshToken = res.refreshToken || res.data?.refreshToken || '';
        const user = res.user || res.data?.user;

        if (token) {
          localStorage.setItem('access_token', token);
          localStorage.setItem('accessToken', token);
          localStorage.setItem('token', token);
        }

        if (refreshToken) {
          localStorage.setItem('refresh_token', refreshToken);
          localStorage.setItem('refreshToken', refreshToken);
        }

        if (user) {
          localStorage.setItem('user', JSON.stringify(user));
          localStorage.setItem('org_status', user.organization?.subscriptionStatus || 'inactive');
          localStorage.setItem('org_name', user.organization?.name || '');
          localStorage.setItem('admin_name', user.name || '');
          localStorage.setItem('activation_email', user.email || '');
          localStorage.setItem('org_id', user.organization?.id || '');
          localStorage.setItem('org_plan', user.organization?.plan || '');
          localStorage.setItem('org_code', user.organization?.orgCode || '');
          localStorage.setItem(
            'org_subscription_status',
            user.organization?.subscriptionStatus || 'inactive',
          );
        }

        // Pre-fetch dynamic tenant modules upon successful login
        if (token) {
          this.moduleService.loadModules(true).subscribe();
        }
      }),
    );
  }

  registerOrganization(payload: RegisterOrgRequest): Observable<RegisterOrgResponse> {
    return this.apiService.post<RegisterOrgResponse>('org/register', payload);
  }

  activateOrganization(payload: ActivateOrgRequest): Observable<ActivateOrgResponse> {
    return this.apiService.post<ActivateOrgResponse>('org/activate', payload);
  }

  getMyOrganization(): Observable<any> {
    return this.apiService.get<any>('org/me');
  }

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('token');
    localStorage.removeItem('jwt');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('org_status');
    localStorage.removeItem('org_name');
    localStorage.removeItem('admin_name');
    localStorage.removeItem('activation_email');
    localStorage.removeItem('org_id');
    localStorage.removeItem('org_plan');
    localStorage.removeItem('org_code');
    localStorage.removeItem('org_subscription_status');
    this.moduleService.clearModules();
  }

  getUser(): AppUser | null {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AppUser;
    } catch {
      return null;
    }
  }

  getOrgStatus(): string {
    return localStorage.getItem('org_status') || 'inactive';
  }

  getToken(): string | null {
    return (
      localStorage.getItem('access_token') ||
      localStorage.getItem('accessToken') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt') ||
      null
    );
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }
}
