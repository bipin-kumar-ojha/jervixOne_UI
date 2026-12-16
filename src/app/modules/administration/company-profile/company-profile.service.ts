import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CompanyLocation, CompanyProfileData } from './company-profile.model';

interface Envelope<T> { success: boolean; message?: string; data: T; }
interface Page<T> extends Envelope<T[]> { pagination: { page: number; limit: number; total: number; totalPages: number }; }

@Injectable({ providedIn: 'root' })
export class CompanyProfileService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/org`;

  updateProfile(payload: Partial<CompanyProfileData>): Observable<Envelope<CompanyProfileData>> {
    return this.http.patch<Envelope<CompanyProfileData>>(`${this.endpoint}/me`, payload);
  }
  updateLegal(payload: Partial<Pick<CompanyProfileData, 'registrationNumber' | 'gstNumber' | 'panNumber' | 'legalStructure'>>): Observable<Envelope<CompanyProfileData>> {
    return this.http.patch<Envelope<CompanyProfileData>>(`${this.endpoint}/me/legal`, payload);
  }
  updateBranding(payload: Pick<CompanyProfileData, 'primaryColor' | 'darkColor' | 'lightColor'>): Observable<Envelope<Partial<CompanyProfileData>>> {
    return this.http.patch<Envelope<Partial<CompanyProfileData>>>(`${this.endpoint}/me/branding`, payload);
  }
  uploadLogo(file: File): Observable<Envelope<{ logoUrl: string }>> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<Envelope<{ logoUrl: string }>>(`${this.endpoint}/me/logo`, body);
  }
  locations(): Observable<CompanyLocation[]> {
    return this.http.get<Page<CompanyLocation>>(`${this.endpoint}/locations`, {
      params: new HttpParams().set('status', 'all').set('page', 1).set('limit', 100),
    }).pipe(map((res) => (res.data || []).map((item) => ({ ...item, id: item.id || item._id || '' }))));
  }
  createLocation(payload: Partial<Omit<CompanyLocation, 'id'>>): Observable<Envelope<CompanyLocation>> {
    return this.http.post<Envelope<CompanyLocation>>(`${this.endpoint}/locations`, payload);
  }
  updateLocation(id: string, payload: Partial<CompanyLocation>): Observable<Envelope<CompanyLocation>> {
    return this.http.patch<Envelope<CompanyLocation>>(`${this.endpoint}/locations/${encodeURIComponent(id)}`, payload);
  }
  deleteLocation(id: string): Observable<Envelope<null>> {
    return this.http.delete<Envelope<null>>(`${this.endpoint}/locations/${encodeURIComponent(id)}`);
  }
}
