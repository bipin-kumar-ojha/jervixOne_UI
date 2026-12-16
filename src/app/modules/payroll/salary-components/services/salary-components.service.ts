import { Injectable, inject } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';
import { ApiEnvelope, SalaryComponent, SalaryComponentListResult, SalaryComponentOption, SalaryComponentPayload, SalaryComponentQuery } from '../models/salary-component.model';

@Injectable({ providedIn: 'root' })
export class SalaryComponentsService {
  private readonly api = inject(ApiService);
  private readonly endpoint = 'payroll/salary-components';

  list(query: SalaryComponentQuery): Observable<SalaryComponentListResult> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => { if (value !== '' && value !== undefined && value !== null) params = params.set(key, String(value)); });
    return this.api.get<ApiEnvelope<SalaryComponent[]>>(`${this.endpoint}?${params.toString()}`).pipe(
      map((response) => ({ data: response.data || [], pagination: response.pagination || { page: query.page, limit: query.limit, total: 0, totalPages: 0 } }))
    );
  }
  get(id: string): Observable<SalaryComponent> { return this.api.get<ApiEnvelope<SalaryComponent>>(`${this.endpoint}/${id}`).pipe(map((r) => r.data)); }
  options(): Observable<SalaryComponentOption[]> { return this.api.get<ApiEnvelope<SalaryComponentOption[]>>(`${this.endpoint}/options`).pipe(map((r) => r.data || [])); }
  create(payload: SalaryComponentPayload): Observable<ApiEnvelope<SalaryComponent>> { return this.api.post<ApiEnvelope<SalaryComponent>>(this.endpoint, payload); }
  update(id: string, payload: Partial<SalaryComponentPayload>): Observable<ApiEnvelope<SalaryComponent>> { return this.api.patch<ApiEnvelope<SalaryComponent>>(`${this.endpoint}/${id}`, payload); }
  updateStatus(id: string, status: 'active' | 'inactive', deactivationReason?: string): Observable<ApiEnvelope<SalaryComponent>> {
    return this.api.patch<ApiEnvelope<SalaryComponent>>(`${this.endpoint}/${id}/status`, { status, ...(deactivationReason ? { deactivationReason } : {}) });
  }
  setup(): Observable<ApiEnvelope<{ createdCount?: number; existingCount?: number }>> { return this.api.post<ApiEnvelope<{ createdCount?: number; existingCount?: number }>>(`${this.endpoint}/setup`, {}); }
}
