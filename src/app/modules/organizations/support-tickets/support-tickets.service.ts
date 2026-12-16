import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ApiEnvelope, CommentType, CreateTicketPayload, IncidentOption, IncidentOptionFilters,
  IncidentOptionPayload, MutationResponse, PaginatedResponse, SupportActivity,
  SupportAttachment, SupportComment, SupportMeta, SupportSummary, SupportTicketStatus,
  TicketDetail, TicketFilters, TicketListItem,
} from './support-tickets.model';

@Injectable({ providedIn: 'root' })
export class SupportTicketsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/support`;
  private meta$?: Observable<SupportMeta>;

  meta(refresh = false): Observable<SupportMeta> {
    if (refresh || !this.meta$) {
      this.meta$ = this.http.get<ApiEnvelope<SupportMeta>>(`${this.endpoint}/meta`).pipe(
        map((res) => this.normalizeMeta(res.data)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.meta$;
  }

  summary(filters: TicketFilters): Observable<SupportSummary> {
    return this.http.get<ApiEnvelope<SupportSummary>>(`${this.endpoint}/tickets/summary`, {
      params: this.params({
        scope: filters.scope, from: filters.from, to: filters.to,
        departmentId: filters.departmentId, locationId: filters.locationId,
        assignedToId: filters.assignedToId,
      }),
    }).pipe(map((res) => res.data));
  }

  tickets(filters: TicketFilters): Observable<PaginatedResponse<TicketListItem>> {
    return this.http.get<PaginatedResponse<TicketListItem>>(`${this.endpoint}/tickets`, {
      params: this.params(filters),
    }).pipe(map((res) => ({
      ...res,
      data: (res.data || []).map((item) => this.normalizeTicket(item)),
      pagination: res.pagination || { page: filters.page, limit: filters.limit, total: 0, totalPages: 0 },
    })));
  }

  ticket(id: string): Observable<TicketDetail> {
    return this.http.get<ApiEnvelope<TicketDetail>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}`)
      .pipe(map((res) => this.normalizeTicket(res.data) as TicketDetail));
  }

  createTicket(payload: CreateTicketPayload, files: File[]): Observable<MutationResponse<TicketDetail>> {
    if (!files.length) return this.http.post<MutationResponse<TicketDetail>>(`${this.endpoint}/tickets`, payload);
    const body = new FormData();
    this.appendForm(body, payload);
    files.forEach((file) => body.append('files', file));
    return this.http.post<MutationResponse<TicketDetail>>(`${this.endpoint}/tickets`, body);
  }

  updateTicket(id: string, payload: Partial<CreateTicketPayload>): Observable<MutationResponse<TicketDetail>> {
    return this.http.patch<MutationResponse<TicketDetail>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}`, payload);
  }

  assign(id: string, assignedToId: string | null, reason: string): Observable<MutationResponse<TicketDetail>> {
    return this.http.patch<MutationResponse<TicketDetail>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/assign`, { assignedToId, reason });
  }

  changeStatus(id: string, status: SupportTicketStatus, reason: string, resolutionSummary?: string): Observable<MutationResponse<TicketDetail>> {
    return this.http.patch<MutationResponse<TicketDetail>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/status`, {
      status, reason, resolutionSummary: resolutionSummary || null,
    });
  }

  reopen(id: string, reason: string): Observable<MutationResponse<TicketDetail>> {
    return this.http.post<MutationResponse<TicketDetail>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/reopen`, { reason });
  }

  updateSla(id: string, payload: { dueAt?: string; slaMinutes?: number; reason: string }): Observable<MutationResponse<TicketDetail>> {
    return this.http.patch<MutationResponse<TicketDetail>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/sla`, payload);
  }

  deleteTicket(id: string): Observable<MutationResponse<null>> {
    return this.http.delete<MutationResponse<null>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}`);
  }

  comments(id: string, includeInternal: boolean): Observable<SupportComment[]> {
    return this.http.get<PaginatedResponse<SupportComment>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/comments`, {
      params: this.params({ page: 1, limit: 100, type: includeInternal ? 'all' : 'public_comment', order: 'asc' }),
    }).pipe(map((res) => res.data || []));
  }

  addComment(id: string, type: CommentType, bodyText: string, files: File[]): Observable<MutationResponse<SupportComment>> {
    if (!files.length) {
      return this.http.post<MutationResponse<SupportComment>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/comments`, { type, body: bodyText });
    }
    const body = new FormData();
    body.append('type', type);
    body.append('body', bodyText);
    files.forEach((file) => body.append('files', file));
    return this.http.post<MutationResponse<SupportComment>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/comments`, body);
  }

  updateComment(ticketId: string, commentId: string, body: string): Observable<MutationResponse<SupportComment>> {
    return this.http.patch<MutationResponse<SupportComment>>(
      `${this.endpoint}/tickets/${encodeURIComponent(ticketId)}/comments/${encodeURIComponent(commentId)}`,
      { body },
    );
  }

  deleteComment(ticketId: string, commentId: string): Observable<MutationResponse<null>> {
    return this.http.delete<MutationResponse<null>>(
      `${this.endpoint}/tickets/${encodeURIComponent(ticketId)}/comments/${encodeURIComponent(commentId)}`,
    );
  }

  activity(id: string, includeInternal: boolean): Observable<SupportActivity[]> {
    return this.http.get<PaginatedResponse<SupportActivity>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/activity`, {
      params: this.params({ page: 1, limit: 100, visibility: includeInternal ? 'all' : 'public', order: 'asc' }),
    }).pipe(map((res) => res.data || []));
  }

  addAttachments(id: string, files: File[]): Observable<MutationResponse<SupportAttachment[]>> {
    const body = new FormData();
    files.forEach((file) => body.append('files', file));
    return this.http.post<MutationResponse<SupportAttachment[]>>(`${this.endpoint}/tickets/${encodeURIComponent(id)}/attachments`, body);
  }

  deleteAttachment(ticketId: string, attachmentId: string): Observable<MutationResponse<null>> {
    return this.http.delete<MutationResponse<null>>(`${this.endpoint}/tickets/${encodeURIComponent(ticketId)}/attachments/${encodeURIComponent(attachmentId)}`);
  }

  downloadAttachment(ticketId: string, attachmentId: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.endpoint}/tickets/${encodeURIComponent(ticketId)}/attachments/${encodeURIComponent(attachmentId)}/download`, {
      observe: 'response', responseType: 'blob',
    });
  }

  exportTickets(filters: TicketFilters): Observable<HttpResponse<Blob>> {
    const { page: _page, limit: _limit, ...values } = filters;
    return this.http.get(`${this.endpoint}/tickets/export`, {
      params: this.params(values), observe: 'response', responseType: 'blob',
    });
  }

  incidentOptions(filters: IncidentOptionFilters): Observable<PaginatedResponse<IncidentOption>> {
    return this.http.get<PaginatedResponse<IncidentOption>>(`${this.endpoint}/incident-options`, {
      params: this.params(filters),
    }).pipe(map((res) => ({ ...res, data: (res.data || []).map((item) => this.normalizeIncident(item)) })));
  }

  createIncidentOption(payload: IncidentOptionPayload): Observable<MutationResponse<IncidentOption>> {
    return this.http.post<MutationResponse<IncidentOption>>(`${this.endpoint}/incident-options`, payload);
  }

  updateIncidentOption(id: string, payload: Partial<IncidentOptionPayload>): Observable<MutationResponse<IncidentOption>> {
    return this.http.patch<MutationResponse<IncidentOption>>(`${this.endpoint}/incident-options/${encodeURIComponent(id)}`, payload);
  }

  setIncidentOptionStatus(id: string, isActive: boolean): Observable<MutationResponse<IncidentOption>> {
    return this.http.patch<MutationResponse<IncidentOption>>(`${this.endpoint}/incident-options/${encodeURIComponent(id)}/status`, { isActive });
  }

  reorderIncidentOptions(items: Array<{ id: string; displayOrder: number }>): Observable<MutationResponse<IncidentOption[]>> {
    return this.http.patch<MutationResponse<IncidentOption[]>>(`${this.endpoint}/incident-options/reorder`, { items });
  }

  deleteIncidentOption(id: string): Observable<MutationResponse<null>> {
    return this.http.delete<MutationResponse<null>>(`${this.endpoint}/incident-options/${encodeURIComponent(id)}`);
  }

  private params(values: object): HttpParams {
    let params = new HttpParams();
    Object.entries(values as Record<string, unknown>).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    });
    return params;
  }

  private appendForm(body: FormData, payload: object): void {
    Object.entries(payload as Record<string, unknown>).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') body.append(key, String(value));
    });
  }

  private normalizeIncident(value: IncidentOption): IncidentOption {
    return { ...value, id: value.id || value._id || '', description: value.description || '', displayOrder: Number(value.displayOrder) || 0 };
  }

  private normalizeTicket<T extends TicketListItem>(value: T): T {
    return { ...value, id: value.id || value._id || '' };
  }

  private normalizeMeta(meta: SupportMeta): SupportMeta {
    return {
      ...meta,
      statuses: meta.statuses || [],
      priorities: meta.priorities || [],
      incidentOptions: (meta.incidentOptions || []).map((item) => this.normalizeIncident(item)),
      locations: (meta.locations || []).map((item) => ({ ...item, id: item.id || item._id || '' })),
      departments: (meta.departments || []).map((item) => ({ ...item, id: item.id || item._id || '' })),
      supportAgents: (meta.supportAgents || []).map((item) => ({ ...item, id: item.id || item._id || '' })),
      defaults: meta.defaults || { priority: 'medium', status: 'open' },
      attachment: meta.attachment || { maximumFileSize: 10 * 1024 * 1024, maximumFiles: 5, allowedTypes: [] },
    };
  }
}
