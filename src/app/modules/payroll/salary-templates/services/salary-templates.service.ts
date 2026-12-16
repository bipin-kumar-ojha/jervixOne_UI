import { HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';
import { ApiEnvelope, SalaryComponentTemplateOption, SalaryTemplate, SalaryTemplateListResult, SalaryTemplateOption, SalaryTemplatePayload, SalaryTemplateQuery } from '../models/salary-template.model';
@Injectable({ providedIn: 'root' })
export class SalaryTemplatesService {
  private readonly api = inject(ApiService); private readonly endpoint = 'payroll/salary-templates';
  list(query: SalaryTemplateQuery): Observable<SalaryTemplateListResult> { let params = new HttpParams(); Object.entries(query).forEach(([key, value]) => { if (value !== '' && value != null) params = params.set(key, String(value)); }); return this.api.get<ApiEnvelope<SalaryTemplate[]>>(`${this.endpoint}?${params}`).pipe(map(r => ({ data: r.data || [], pagination: r.pagination || { page: query.page, limit: query.limit, total: 0, totalPages: 0 } }))); }
  get(id: string): Observable<SalaryTemplate> { return this.api.get<ApiEnvelope<SalaryTemplate>>(`${this.endpoint}/${id}`).pipe(map(r => r.data)); }
  options(): Observable<SalaryTemplateOption[]> { return this.api.get<ApiEnvelope<SalaryTemplateOption[]>>(`${this.endpoint}/options`).pipe(map(r => r.data || [])); }
  componentOptions(): Observable<SalaryComponentTemplateOption[]> { return this.api.get<ApiEnvelope<SalaryComponentTemplateOption[]>>('payroll/salary-components/options').pipe(map(r => r.data || [])); }
  create(payload: SalaryTemplatePayload): Observable<ApiEnvelope<SalaryTemplate>> { return this.api.post<ApiEnvelope<SalaryTemplate>>(this.endpoint, payload); }
  update(id: string, payload: SalaryTemplatePayload): Observable<ApiEnvelope<SalaryTemplate>> { return this.api.patch<ApiEnvelope<SalaryTemplate>>(`${this.endpoint}/${id}`, payload); }
  updateStatus(id: string, status: 'active' | 'inactive', reason?: string): Observable<ApiEnvelope<SalaryTemplate>> { return this.api.patch<ApiEnvelope<SalaryTemplate>>(`${this.endpoint}/${id}/status`, { status, ...(reason ? { reason } : {}) }); }
  duplicate(id: string, name: string, code: string): Observable<ApiEnvelope<SalaryTemplate>> { return this.api.post<ApiEnvelope<SalaryTemplate>>(`${this.endpoint}/${id}/duplicate`, { name, code }); }
}
