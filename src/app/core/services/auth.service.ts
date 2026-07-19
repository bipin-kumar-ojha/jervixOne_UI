import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Observable, tap } from 'rxjs';
import {
  AppUser,
  RegisterOrgRequest,
  RegisterOrgResponse,
  ActivateOrgRequest,
  ActivateOrgResponse,
} from '../models/user.model';

interface LoginResponse {
  success: boolean;
  accessToken: string;
  refreshToken: string;
  user: AppUser;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(private apiService: ApiService) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.apiService.post<LoginResponse>('auth/login', { email, password }).pipe(
      tap((res) => {
        // ✅ FIXED: use localStorage everywhere — was sessionStorage here
        localStorage.setItem('access_token', res.accessToken);
        localStorage.setItem('refresh_token', res.refreshToken);
        localStorage.setItem('user', JSON.stringify(res.user));
        localStorage.setItem('org_status', res.user.organization?.subscriptionStatus || 'inactive');
        localStorage.setItem('org_name', res.user.organization?.name || '');
        localStorage.setItem('admin_name', res.user.name || '');
        localStorage.setItem('activation_email', res.user.email || '');
        localStorage.setItem('org_id', res.user.organization?.id || '');
        localStorage.setItem('org_plan', res.user.organization?.plan || '');
        localStorage.setItem('org_code', res.user.organization?.orgCode || '');
        localStorage.setItem(
          'org_subscription_status',
          res.user.organization?.subscriptionStatus || 'inactive',
        );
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
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('org_status');
    localStorage.removeItem('org_name');
    localStorage.removeItem('admin_name');
    localStorage.removeItem('activation_email');
    localStorage.removeItem('org_id');
    localStorage.removeItem('org_plan');
    localStorage.removeItem('org_code');
    localStorage.removeItem('org_subscription_status');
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
    // ✅ Already correct — localStorage
    return localStorage.getItem('access_token');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }
  
}
