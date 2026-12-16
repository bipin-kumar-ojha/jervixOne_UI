import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subject, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AttendanceActionResult, AttendanceBreak, AttendanceCorrectionRequest, AttendanceFilter,
  AttendanceHistory, AttendanceHistoryResult, AttendanceListResult, AttendancePagination,
  AttendanceRecord, AttendanceSettings, AttendanceStatus, AttendanceSummary, CheckInPayload, ManualAttendancePayload,
  CheckOutPayload, CorrectionFilter, CorrectionListResult, CreateCorrectionRequestPayload,
  MonthlyAttendanceDay, MonthlyAttendanceSummary, MyAttendance, PunctualityStatus,
  UpdateAttendancePayload, WorkMode, BiometricPreview, BiometricImportBatch, UpdateAttendanceSettingsRequest, Weekday,
} from '../models/attendance.model';

interface ApiEnvelope<T> { success: boolean; message?: string; data: T; pagination?: Partial<AttendancePagination>; }
interface BackendBreak { _id?: string; id?: string; startedAt?: string; endedAt?: string | null; durationMinutes?: number; }
interface BackendAttendance {
  _id?: string; id?: string; employeeId?: string | BackendEmployee; employee?: BackendEmployee;
  employeeCode?: string; employeeName?: string; department?: string | NamedEntity; team?: string | NamedEntity;
  organizationId?: string; attendanceDate?: string; date?: string; checkIn?: string | null; checkOut?: string | null; checkoutAt?: string | null;
  checkInAt?: string | null; checkOutAt?: string | null; breakMinutes?: number; totalBreakMinutes?: number;
  workingMinutes?: number; totalWorkingMinutes?: number; workMode?: WorkMode; status?: AttendanceStatus;
  punctuality?: PunctualityStatus; punctualityStatus?: PunctualityStatus; breaks?: BackendBreak[];
  source?: string | null; channel?: string | null; approvalStatus?: string | null; lateMinutes?: number; earlyExitMinutes?: number; overtimeMinutes?: number;
  checkInNote?: string | null; checkOutNote?: string | null; checkoutNote?: string | null; manualUpdateReason?: string | null; importBatchId?: string | null;
  canCheckIn?: boolean; canCheckOut?: boolean; canStartBreak?: boolean; canEndBreak?: boolean; createdAt?: string; updatedAt?: string;
  notes?: string; note?: string; remarks?: string; device?: string; ipAddress?: string; isManualUpdate?: boolean;
  updatedBy?: string | NamedEntity; state?: MyAttendance['state']; serverCurrentTime?: string;
  holiday?: MyAttendance['holiday'];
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

  getTodayAttendance(): Observable<MyAttendance> {
    return this.http.get<ApiEnvelope<BackendAttendance>>(`${this.endpoint}/today`).pipe(map((res) => this.normalizeMyAttendance(res.data)));
  }
  getMyAttendance(): Observable<MyAttendance> { return this.getTodayAttendance(); }

  checkIn(payload: CheckInPayload): Observable<AttendanceActionResult<MyAttendance>> { return this.personalAction('check-in', payload); }
  startBreak(payload: { note?: string } = {}): Observable<AttendanceActionResult<MyAttendance>> { return this.personalAction('break/start', payload); }
  endBreak(): Observable<AttendanceActionResult<MyAttendance>> { return this.personalAction('break/end', {}); }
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
    return this.http.get<ApiEnvelope<Record<string, any>>>(`${this.endpoint}/settings`).pipe(map((res) => this.normalizeSettings(res.data)));
  }

  updateAttendanceSettings(payload: UpdateAttendanceSettingsRequest): Observable<AttendanceActionResult<AttendanceSettings>> { return this.http.patch<ApiEnvelope<Record<string, any>>>(`${this.endpoint}/settings`, payload, { observe: 'response' }).pipe(map((res) => ({ data: this.normalizeSettings(res.body?.data || {}), message: res.body?.message || 'Attendance settings updated.', status: res.status }))); }

  createManualAttendance(payload: ManualAttendancePayload): Observable<AttendanceActionResult<AttendanceRecord>> { return this.recordMutation('post', 'manual', payload); }
  updateManualAttendance(id: string, payload: UpdateAttendancePayload): Observable<AttendanceActionResult<AttendanceRecord>> { return this.recordMutation('patch', `${encodeURIComponent(id)}/manual`, payload); }
  approveAttendance(id: string): Observable<AttendanceActionResult<AttendanceRecord>> { return this.recordMutation('patch', `${encodeURIComponent(id)}/approve`, {}); }
  rejectAttendance(id: string, rejectionReason: string): Observable<AttendanceActionResult<AttendanceRecord>> { return this.recordMutation('patch', `${encodeURIComponent(id)}/reject`, { rejectionReason }); }
  previewBiometric(file: File): Observable<BiometricPreview> { const body = new FormData(); body.append('file', file); return this.http.post<ApiEnvelope<BiometricPreview>>(`${this.endpoint}/biometric/preview`, body).pipe(map((res) => res.data)); }
  importBiometric(file: File, conflictAction: 'skip' | 'replace'): Observable<AttendanceActionResult<BiometricImportBatch>> { const body = new FormData(); body.append('file', file); body.append('conflictAction', conflictAction); body.append('fileName', file.name); return this.http.post<ApiEnvelope<BiometricImportBatch>>(`${this.endpoint}/biometric/import`, body, { observe: 'response' }).pipe(map((res) => ({ data: res.body!.data, message: res.body?.message || 'Biometric attendance imported.', status: res.status }))); }
  getBiometricImports(page = 1, limit = 20): Observable<{ imports: BiometricImportBatch[]; pagination: AttendancePagination }> { return this.http.get<ApiEnvelope<BiometricImportBatch[]>>(`${this.endpoint}/biometric/imports`, { params: { page, limit } }).pipe(map((res) => ({ imports: res.data || [], pagination: this.normalizePagination(res.pagination, page, limit, res.data?.length || 0) }))); }

  exportAttendance(filters: AttendanceFilter): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.endpoint}/export`, { params: this.recordParams(filters).delete('page').delete('limit'), observe: 'response', responseType: 'blob' });
  }

  notifyAttendanceChanged(): void { this.attendanceChangedSubject.next(); }

  private personalAction(path: string, payload: object): Observable<AttendanceActionResult<MyAttendance>> {
    return this.http.post<ApiEnvelope<BackendAttendance>>(`${this.endpoint}/${path}`, payload, { observe: 'response' }).pipe(map((res) => ({ data: this.normalizeMyAttendance(res.body?.data || {}), message: res.body?.message || 'Attendance updated successfully.', status: res.status })));
  }

  private recordMutation(method: 'post' | 'patch', path: string, payload: object): Observable<AttendanceActionResult<AttendanceRecord>> { return this.http.request<ApiEnvelope<BackendAttendance>>(method, `${this.endpoint}/${path}`, { body: payload, observe: 'response' }).pipe(map((res) => ({ data: this.normalizeRecord(res.body?.data || {}), message: res.body?.message || 'Attendance updated successfully.', status: res.status }))); }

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
      organizationId: value.organizationId, attendanceDate: value.attendanceDate || value.date || '', state: this.normalizeState(value.state),
      checkInAt: value.checkInAt ?? value.checkIn ?? null, checkOutAt: value.checkOutAt ?? value.checkoutAt ?? value.checkOut ?? null,
      source: value.source === 'web' ? 'portal' : value.source ?? null, channel: value.source === 'web' ? 'web' : value.channel ?? null, approvalStatus: (value.approvalStatus as AttendanceRecord['approvalStatus']) ?? null,
      lateMinutes: this.number(value.lateMinutes), earlyExitMinutes: this.number(value.earlyExitMinutes), overtimeMinutes: this.number(value.overtimeMinutes),
      manualUpdateReason: value.manualUpdateReason ?? null, importBatchId: value.importBatchId ?? null, checkInNote: value.checkInNote ?? null, checkOutNote: value.checkOutNote ?? value.checkoutNote ?? null, remarks: value.remarks ?? null,
      canCheckIn: value.canCheckIn, canCheckOut: value.canCheckOut, canStartBreak: value.canStartBreak, canEndBreak: value.canEndBreak, createdAt: value.createdAt, updatedAt: value.updatedAt,
      date: value.attendanceDate || value.date || '', checkIn: value.checkInAt ?? value.checkIn ?? null, checkOut: value.checkOutAt ?? value.checkoutAt ?? value.checkOut ?? null,
      breakMinutes: this.number(value.breakMinutes ?? value.totalBreakMinutes), workingMinutes: this.number(value.workingMinutes ?? value.totalWorkingMinutes),
      totalBreakMinutes: this.number(value.totalBreakMinutes ?? value.breakMinutes), totalWorkingMinutes: this.number(value.totalWorkingMinutes ?? value.workingMinutes),
      workMode: value.workMode || null, status: value.status ?? null, punctualityStatus: value.punctualityStatus || value.punctuality || 'Not Applicable', punctuality: value.punctualityStatus || value.punctuality || 'Not Applicable',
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
    return { ...record, serverCurrentTime: value?.serverCurrentTime || new Date().toISOString(), holiday: value?.holiday || null };
  }

  private normalizeHistory(value: BackendAttendance): AttendanceHistory { return { ...this.normalizeRecord(value), holiday: value.holiday || null }; }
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

  private recordParams(filters: AttendanceFilter): HttpParams { return this.cleanParams({ search: filters.search, date: filters.date, startDate: filters.date ? undefined : filters.startDate, endDate: filters.date ? undefined : filters.endDate, employeeId: filters.employeeId, departmentId: filters.departmentId || filters.department, teamId: filters.teamId || filters.team, status: filters.status, source: filters.source, approvalStatus: filters.approvalStatus, workMode: filters.workMode, punctualityStatus: filters.punctualityStatus, sortBy: filters.sortBy, sortDirection: filters.sortDirection, page: filters.page, limit: filters.limit }); }
  private summaryParams(filters?: Partial<AttendanceFilter>): HttpParams { return this.cleanParams({ date: filters?.date, departmentId: filters?.departmentId || filters?.department, teamId: filters?.teamId || filters?.team, status: filters?.status, workMode: filters?.workMode }); }
  private cleanParams(values: Record<string, string | number | undefined>): HttpParams { let params = new HttpParams(); Object.entries(values).forEach(([key, value]) => { if (value !== undefined && value !== '') params = params.set(key, String(value)); }); return params; }
  private normalizePagination(value: Partial<AttendancePagination> | undefined, page: number, limit: number, fallbackTotal: number): AttendancePagination { const total = this.number(value?.total ?? fallbackTotal); return { page: this.number(value?.page) || page, limit: this.number(value?.limit) || limit, total, pages: this.number(value?.pages) || Math.max(1, Math.ceil(total / limit)) }; }
  private normalizeSummary(value: AttendanceSummary): AttendanceSummary { return { totalEmployees: this.number(value?.totalEmployees), presentToday: this.number(value?.presentToday), absentToday: this.number(value?.absentToday), lateToday: this.number(value?.lateToday), onLeave: this.number(value?.onLeave), workingRemotely: this.number(value?.workingRemotely) }; }
  private normalizeSettings(value: any): AttendanceSettings { const grace = this.number(value?.graceMinutes ?? value?.gracePeriodMinutes ?? 0); const full = this.number(value?.fullDayMinutes ?? value?.fullDayRequiredMinutes ?? 480); const half = this.number(value?.halfDayMinutes ?? value?.halfDayMinimumMinutes ?? 240); const weekends = (value?.weekendDays ?? value?.weeklyOffs ?? ['Saturday', 'Sunday']) as Weekday[]; return { id: value?.id || value?._id, officeStartTime: value?.officeStartTime || '09:30', officeEndTime: value?.officeEndTime || '18:30', timezone: value?.timezone || 'Asia/Kolkata', graceMinutes: grace, fullDayMinutes: full, halfDayMinutes: half, weekendDays: weekends, breakTrackingEnabled: value?.breakTrackingEnabled ?? true, overtimeEnabled: value?.overtimeEnabled ?? true, lateMarkEnabled: value?.lateMarkEnabled ?? true, earlyExitEnabled: value?.earlyExitEnabled ?? true, requireAttendanceApproval: value?.requireAttendanceApproval ?? false, allowPortalCheckIn: value?.allowPortalCheckIn ?? true, allowManualAttendance: value?.allowManualAttendance ?? true, allowBiometricCsv: value?.allowBiometricCsv ?? true, gracePeriodMinutes: grace, fullDayRequiredMinutes: full, halfDayMinimumMinutes: half, workingDays: value?.workingDays || [], weeklyOffs: weekends, allowedWorkModes: value?.allowedWorkModes || ['Work From Home', 'Office', 'Hybrid', 'Field'], maximumBreakMinutes: this.number(value?.maximumBreakMinutes), allowCorrectionRequests: Boolean(value?.allowCorrectionRequests), createdAt: value?.createdAt, updatedAt: value?.updatedAt }; }
  private normalizeMonthlySummary(value?: Partial<MonthlyAttendanceSummary>): MonthlyAttendanceSummary { return { presentDays: this.number(value?.presentDays), absentDays: this.number(value?.absentDays), leaveDays: this.number(value?.leaveDays), lateCount: this.number(value?.lateCount), totalWorkingMinutes: this.number(value?.totalWorkingMinutes), averageWorkingMinutes: this.number(value?.averageWorkingMinutes) }; }
  private entityName(value: string | NamedEntity | undefined, fallback: string): string { return typeof value === 'string' ? value : value?.name || value?.teamName || fallback; }
  private stringValue(value: unknown): string | null { return typeof value === 'string' && value ? value : null; }
  private number(value: unknown): number { const parsed = Number(value); return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : 0; }
  private normalizeState(value?: string): string { return ({ 'not-checked-in': 'not_checked_in', working: 'checked_in', 'on-break': 'on_break', 'checked-out': 'checked_out' } as Record<string, string>)[value || ''] || value || 'not_checked_in'; }
  private valuesLabel(values: Record<string, unknown>): string { const entries = Object.entries(values).filter(([, value]) => value !== null && value !== undefined && value !== ''); return entries.length ? entries.map(([key, value]) => `${key}: ${String(value)}`).join(' · ') : 'Not available'; }
}
