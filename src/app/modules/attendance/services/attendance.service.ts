import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subject, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AttendanceActionResult, AttendanceBreak, AttendanceCorrectionRequest, AttendanceFilter,
  AttendanceHistory, AttendanceHistoryResult, AttendanceListResult, AttendancePagination,
  AttendanceRecord, AttendanceSettings, AttendanceStatus, AttendanceSummary, CheckInPayload,
  CheckOutPayload, CorrectionFilter, CorrectionListResult, CreateCorrectionRequestPayload,
  MonthlyAttendanceDay, MonthlyAttendanceSummary, MyAttendance, PunctualityStatus,
  UpdateAttendancePayload, WorkMode,
} from '../models/attendance.model';

interface ApiEnvelope<T> { success: boolean; message?: string; data: T; pagination?: Partial<AttendancePagination>; }
interface BackendBreak { _id?: string; id?: string; startedAt?: string; endedAt?: string | null; durationMinutes?: number; }
interface BackendAttendance {
  _id?: string; id?: string; employeeId?: string | BackendEmployee; employee?: BackendEmployee;
  employeeCode?: string; employeeName?: string; department?: string | NamedEntity; team?: string | NamedEntity;
  attendanceDate?: string; date?: string; checkIn?: string | null; checkOut?: string | null;
  checkInAt?: string | null; checkOutAt?: string | null; breakMinutes?: number; totalBreakMinutes?: number;
  workingMinutes?: number; totalWorkingMinutes?: number; workMode?: WorkMode; status?: AttendanceStatus;
  punctuality?: PunctualityStatus; punctualityStatus?: PunctualityStatus; breaks?: BackendBreak[];
  notes?: string; note?: string; device?: string; ipAddress?: string; isManualUpdate?: boolean;
  updatedBy?: string | NamedEntity; state?: MyAttendance['state']; serverCurrentTime?: string;
  pendingCorrection?: BackendCorrection | null; pendingCorrectionRequest?: BackendCorrection | null;
  activeCorrectionRequest?: BackendCorrection | null;
  activityHistory?: Array<{ action?: string; timestamp?: string; performedBy?: string | NamedEntity; description?: string }>;
}
interface BackendEmployee { _id?: string; id?: string; employeeId?: string; employeeCode?: string; name?: string; department?: string | NamedEntity; team?: string | NamedEntity; }
interface NamedEntity { _id?: string; id?: string; name?: string; teamName?: string; }
interface BackendCorrection extends Partial<Omit<AttendanceCorrectionRequest, 'employeeId' | 'attendanceId'>> {
  _id?: string; requestCode?: string; employeeId?: string | BackendEmployee; employee?: BackendEmployee;
  attendanceId?: string | { _id?: string; id?: string };
  currentValues?: Record<string, unknown>; requestedValues?: Record<string, unknown>;
  createdAt?: string; reviewedAt?: string | null; reviewerId?: string | NamedEntity;
}

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/attendance`;
  private readonly attendanceChangedSubject = new Subject<void>();
  readonly attendanceChanged$ = this.attendanceChangedSubject.asObservable();

  getAttendanceSummary(filters?: Partial<AttendanceFilter>): Observable<AttendanceSummary> {
    return this.http.get<ApiEnvelope<AttendanceSummary>>(`${this.endpoint}/summary`, { params: this.summaryParams(filters) }).pipe(map((res) => this.normalizeSummary(res.data)));
  }

  getAttendanceRecords(filters: AttendanceFilter): Observable<AttendanceListResult> {
    return this.http.get<ApiEnvelope<BackendAttendance[]>>(this.endpoint, { params: this.recordParams(filters) }).pipe(map((res) => ({ records: (res.data || []).map((item) => this.normalizeRecord(item)), pagination: this.normalizePagination(res.pagination, filters.page, filters.limit, res.data?.length || 0) })));
  }

  getAttendanceById(id: string): Observable<AttendanceRecord> {
    return this.http.get<ApiEnvelope<BackendAttendance>>(`${this.endpoint}/${encodeURIComponent(id)}`).pipe(map((res) => this.normalizeRecord(res.data)));
  }

  updateAttendance(id: string, payload: UpdateAttendancePayload): Observable<AttendanceActionResult<AttendanceRecord>> {
    return this.http.patch<ApiEnvelope<BackendAttendance>>(`${this.endpoint}/${encodeURIComponent(id)}`, payload, { observe: 'response' }).pipe(map((res) => ({
      data: this.normalizeRecord(res.body?.data || {}),
      message: res.body?.message || (res.status === 202 ? 'Attendance correction submitted and is waiting for approval.' : 'Attendance updated successfully.'),
      status: res.status,
    })));
  }

  getMyAttendance(): Observable<MyAttendance> {
    return this.http.get<ApiEnvelope<BackendAttendance>>(`${this.endpoint}/my/today`).pipe(map((res) => this.normalizeMyAttendance(res.data)));
  }

  checkIn(payload: CheckInPayload): Observable<AttendanceActionResult<MyAttendance>> { return this.personalAction('check-in', payload); }
  startBreak(payload: { note?: string } = {}): Observable<AttendanceActionResult<MyAttendance>> { return this.personalAction('breaks/start', payload); }
  endBreak(): Observable<AttendanceActionResult<MyAttendance>> { return this.personalAction('breaks/end', {}); }
  checkOut(payload: CheckOutPayload): Observable<AttendanceActionResult<MyAttendance>> { return this.personalAction('check-out', payload); }

  getMyAttendanceHistory(month: string, page = 1, limit = 31): Observable<AttendanceHistoryResult> {
    const params = new HttpParams().set('month', month).set('page', page).set('limit', limit);
    return this.http.get<ApiEnvelope<{ history?: BackendAttendance[]; calendar?: MonthlyAttendanceDay[]; summary?: Partial<MonthlyAttendanceSummary> }>>(`${this.endpoint}/my/history`, { params }).pipe(map((res) => ({
      history: (res.data?.history || []).map((item) => this.normalizeHistory(item)), calendar: (res.data?.calendar || []).filter((item) => Boolean(item?.date && item?.status)),
      summary: this.normalizeMonthlySummary(res.data?.summary), pagination: res.pagination ? this.normalizePagination(res.pagination, page, limit, res.data?.history?.length || 0) : undefined,
    })));
  }

  getCorrectionRequests(filters: CorrectionFilter): Observable<CorrectionListResult> {
    const params = this.cleanParams({ scope: filters.scope, search: filters.search, status: filters.status, page: filters.page, limit: filters.limit });
    return this.http.get<ApiEnvelope<BackendCorrection[]>>(`${this.endpoint}/corrections`, { params }).pipe(map((res) => ({ requests: (res.data || []).map((item) => this.normalizeCorrection(item)), pagination: this.normalizePagination(res.pagination, filters.page, filters.limit, res.data?.length || 0) })));
  }

  getCorrectionRequestById(id: string): Observable<AttendanceCorrectionRequest> {
    return this.http.get<ApiEnvelope<BackendCorrection>>(`${this.endpoint}/corrections/${encodeURIComponent(id)}`).pipe(map((res) => this.normalizeCorrection(res.data)));
  }

  createCorrectionRequest(payload: CreateCorrectionRequestPayload): Observable<AttendanceActionResult<AttendanceCorrectionRequest>> {
    return this.http.post<ApiEnvelope<BackendCorrection>>(`${this.endpoint}/corrections`, payload, { observe: 'response' }).pipe(map((res) => ({
      data: this.normalizeCorrection(res.body?.data || {}),
      message: res.body?.message || (res.status === 202 ? 'Attendance correction submitted and is waiting for approval.' : 'Correction request submitted.'),
      status: res.status,
    })));
  }

  approveCorrectionRequest(id: string, comment: string): Observable<AttendanceActionResult<AttendanceCorrectionRequest>> { return this.reviewCorrection(id, 'approve', comment); }
  rejectCorrectionRequest(id: string, comment: string): Observable<AttendanceActionResult<AttendanceCorrectionRequest>> { return this.reviewCorrection(id, 'reject', comment); }
  cancelCorrectionRequest(id: string): Observable<AttendanceActionResult<AttendanceCorrectionRequest>> { return this.reviewCorrection(id, 'cancel', ''); }

  getAttendanceSettings(): Observable<AttendanceSettings> {
    return this.http.get<ApiEnvelope<AttendanceSettings>>(`${this.endpoint}/settings`).pipe(map((res) => ({
      officeStartTime: res.data?.officeStartTime || '09:30', officeEndTime: res.data?.officeEndTime || '18:30', timezone: res.data?.timezone || 'UTC',
      gracePeriodMinutes: this.number(res.data?.gracePeriodMinutes), fullDayRequiredMinutes: this.number(res.data?.fullDayRequiredMinutes), halfDayMinimumMinutes: this.number(res.data?.halfDayMinimumMinutes),
      workingDays: res.data?.workingDays || [], weeklyOffs: res.data?.weeklyOffs || [], allowedWorkModes: res.data?.allowedWorkModes || [], maximumBreakMinutes: this.number(res.data?.maximumBreakMinutes), allowCorrectionRequests: Boolean(res.data?.allowCorrectionRequests),
    })));
  }

  exportAttendance(filters: AttendanceFilter): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.endpoint}/export`, { params: this.recordParams(filters).delete('page').delete('limit'), observe: 'response', responseType: 'blob' });
  }

  notifyAttendanceChanged(): void { this.attendanceChangedSubject.next(); }

  private personalAction(path: string, payload: object): Observable<AttendanceActionResult<MyAttendance>> {
    return this.http.post<ApiEnvelope<BackendAttendance>>(`${this.endpoint}/my/${path}`, payload, { observe: 'response' }).pipe(map((res) => ({ data: this.normalizeMyAttendance(res.body?.data || {}), message: res.body?.message || 'Attendance updated successfully.', status: res.status })));
  }

  private reviewCorrection(id: string, action: 'approve' | 'reject' | 'cancel', comment: string): Observable<AttendanceActionResult<AttendanceCorrectionRequest>> {
    const fallback = action === 'approve' ? 'Request approved successfully.' : action === 'reject' ? 'Request rejected successfully.' : 'Request cancelled successfully.';
    return this.http.post<ApiEnvelope<BackendCorrection>>(`${this.endpoint}/corrections/${encodeURIComponent(id)}/${action}`, action === 'cancel' ? {} : { comment }, { observe: 'response' }).pipe(map((res) => ({ data: this.normalizeCorrection(res.body?.data || {}), message: res.body?.message || fallback, status: res.status })));
  }

  private normalizeRecord(value: BackendAttendance): AttendanceRecord {
    const employee = typeof value.employeeId === 'object' ? value.employeeId : value.employee;
    return {
      id: value.id || value._id || '', employeeId: typeof value.employeeId === 'string' ? value.employeeId : employee?.id || employee?._id || '',
      employeeCode: value.employeeCode || employee?.employeeCode || employee?.employeeId || '—', employeeName: value.employeeName || employee?.name || 'Unknown employee',
      department: this.entityName(value.department || employee?.department, 'Unassigned'), team: this.entityName(value.team || employee?.team, 'Unassigned'),
      date: value.attendanceDate || value.date || '', checkIn: value.checkIn || value.checkInAt || null, checkOut: value.checkOut || value.checkOutAt || null,
      breakMinutes: this.number(value.breakMinutes ?? value.totalBreakMinutes), workingMinutes: this.number(value.workingMinutes ?? value.totalWorkingMinutes),
      workMode: value.workMode || 'Office', status: value.status || 'Absent', punctuality: value.punctuality || value.punctualityStatus || 'Not Applicable',
      breaks: (value.breaks || []).map((item) => this.normalizeBreak(item)), notes: value.notes || value.note || '', device: value.device || 'Not available', ipAddress: value.ipAddress || 'Not available',
      isManualUpdate: Boolean(value.isManualUpdate), updatedBy: this.entityName(value.updatedBy, 'System'),
      pendingCorrection: value.pendingCorrection || value.pendingCorrectionRequest || value.activeCorrectionRequest
        ? this.normalizeCorrection((value.pendingCorrection || value.pendingCorrectionRequest || value.activeCorrectionRequest)!)
        : null,
      activityHistory: (value.activityHistory || []).map((item) => ({ action: item.action || 'Updated', timestamp: item.timestamp || '', performedBy: this.entityName(item.performedBy, 'System'), description: item.description || '' })),
    };
  }

  private normalizeMyAttendance(value: BackendAttendance): MyAttendance {
    const record = this.normalizeRecord(value || {});
    return { employeeName: record.employeeName, date: record.date, state: value?.state || 'not-checked-in', checkIn: record.checkIn, checkOut: record.checkOut,
      workMode: record.workMode, status: value?.status || 'Not Checked In', breaks: record.breaks, note: record.notes,
      breakMinutes: record.breakMinutes, workingMinutes: record.workingMinutes, serverCurrentTime: value?.serverCurrentTime || new Date().toISOString() };
  }

  private normalizeHistory(value: BackendAttendance): AttendanceHistory { const item = this.normalizeRecord(value); return { id: item.id, date: item.date, checkIn: item.checkIn, checkOut: item.checkOut, breakMinutes: item.breakMinutes, workingMinutes: item.workingMinutes, status: item.status, workMode: item.workMode, pendingCorrection: item.pendingCorrection }; }
  private normalizeBreak(value: BackendBreak): AttendanceBreak { return { id: value.id || value._id || '', startedAt: value.startedAt || '', endedAt: value.endedAt || null, durationMinutes: this.number(value.durationMinutes) }; }
  private normalizeCorrection(value: BackendCorrection): AttendanceCorrectionRequest {
    const employee = typeof value.employeeId === 'object' ? value.employeeId : value.employee;
    const currentValues = value.currentValues || {}; const requestedValues = value.requestedValues || {};
    const id = value._id || value.id || '';
    const attendanceId = typeof value.attendanceId === 'string' ? value.attendanceId : value.attendanceId?.id || value.attendanceId?._id || '';
    return { id, requestCode: value.requestCode || id, attendanceId, employeeId: typeof value.employeeId === 'string' ? value.employeeId : employee?.id || employee?._id || '', employeeName: value.employeeName || employee?.name || 'Unknown employee',
      attendanceDate: value.attendanceDate || '', type: value.type || 'Other', currentAttendance: value.currentAttendance || this.valuesLabel(currentValues), requestedAttendance: value.requestedAttendance || this.valuesLabel(requestedValues),
      requestedCheckIn: value.requestedCheckIn || this.stringValue(requestedValues['checkIn']) || this.stringValue(requestedValues['checkInAt']), requestedCheckOut: value.requestedCheckOut || this.stringValue(requestedValues['checkOut']) || this.stringValue(requestedValues['checkOutAt']),
      requestedWorkMode: value.requestedWorkMode || (requestedValues['workMode'] as WorkMode | undefined) || null, reason: value.reason || '', submittedAt: value.submittedAt || value.createdAt || '', status: value.status || 'Pending',
      reviewer: value.reviewer || this.entityName(value.reviewerId, '') || null, reviewerComment: value.reviewerComment || '', employeeNotes: value.employeeNotes || '', attachmentName: value.attachmentName || null,
      isMine: Boolean(value.isMine), currentValues, requestedValues, reviewedAt: value.reviewedAt || null };
  }

  private recordParams(filters: AttendanceFilter): HttpParams { return this.cleanParams({ search: filters.search, date: filters.date, departmentId: filters.departmentId || filters.department, teamId: filters.teamId || filters.team, status: filters.status, workMode: filters.workMode, sortBy: filters.sortBy, sortDirection: filters.sortDirection, page: filters.page, limit: filters.limit }); }
  private summaryParams(filters?: Partial<AttendanceFilter>): HttpParams { return this.cleanParams({ date: filters?.date, departmentId: filters?.departmentId || filters?.department, teamId: filters?.teamId || filters?.team, status: filters?.status, workMode: filters?.workMode }); }
  private cleanParams(values: Record<string, string | number | undefined>): HttpParams { let params = new HttpParams(); Object.entries(values).forEach(([key, value]) => { if (value !== undefined && value !== '') params = params.set(key, String(value)); }); return params; }
  private normalizePagination(value: Partial<AttendancePagination> | undefined, page: number, limit: number, fallbackTotal: number): AttendancePagination { const total = this.number(value?.total ?? fallbackTotal); return { page: this.number(value?.page) || page, limit: this.number(value?.limit) || limit, total, pages: this.number(value?.pages) || Math.max(1, Math.ceil(total / limit)) }; }
  private normalizeSummary(value: AttendanceSummary): AttendanceSummary { return { totalEmployees: this.number(value?.totalEmployees), presentToday: this.number(value?.presentToday), absentToday: this.number(value?.absentToday), lateToday: this.number(value?.lateToday), onLeave: this.number(value?.onLeave), workingRemotely: this.number(value?.workingRemotely) }; }
  private normalizeMonthlySummary(value?: Partial<MonthlyAttendanceSummary>): MonthlyAttendanceSummary { return { presentDays: this.number(value?.presentDays), absentDays: this.number(value?.absentDays), leaveDays: this.number(value?.leaveDays), lateCount: this.number(value?.lateCount), totalWorkingMinutes: this.number(value?.totalWorkingMinutes), averageWorkingMinutes: this.number(value?.averageWorkingMinutes) }; }
  private entityName(value: string | NamedEntity | undefined, fallback: string): string { return typeof value === 'string' ? value : value?.name || value?.teamName || fallback; }
  private stringValue(value: unknown): string | null { return typeof value === 'string' && value ? value : null; }
  private number(value: unknown): number { const parsed = Number(value); return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : 0; }
  private valuesLabel(values: Record<string, unknown>): string { const entries = Object.entries(values).filter(([, value]) => value !== null && value !== undefined && value !== ''); return entries.length ? entries.map(([key, value]) => `${key}: ${String(value)}`).join(' · ') : 'Not available'; }
}
