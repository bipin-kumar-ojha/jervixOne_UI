import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PermissionService } from '../../../../core/services/permission.service';
import { AlertService } from '../../../../core/services/alert.service';
import { AttendanceCorrectionRequest, CorrectionFilter, CorrectionType, WorkMode } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({ selector: 'app-attendance-corrections', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterModule], templateUrl: './attendance-corrections.html', styleUrls: ['./attendance-corrections.scss', './attendance-corrections-fixes.scss', '../../attendance-responsive.scss'] })
export class AttendanceCorrections implements OnInit, OnDestroy {
  private service = inject(AttendanceService);
  private permissions = inject(PermissionService);
  private alerts = inject(AlertService);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly requests = signal<AttendanceCorrectionRequest[]>([]);
  readonly minePending = signal<AttendanceCorrectionRequest[]>([]);
  readonly activeTab = signal<CorrectionFilter['scope']>('mine');
  readonly selected = signal<AttendanceCorrectionRequest | null>(null);
  readonly requestDialog = signal(false);
  readonly reviewMode = signal<'approve' | 'reject' | null>(null);
  readonly toast = signal<{ type: 'success' | 'error'; message: string } | null>(null);
  readonly correctionTypes: CorrectionType[] = ['Missing Check-in', 'Missing Checkout', 'Incorrect Check-in', 'Incorrect Checkout', 'Incorrect Work Mode', 'Incorrect Break Duration', 'Other'];
  readonly workModes: WorkMode[] = ['Office', 'Work From Home', 'Hybrid', 'Field'];
  readonly filterForm = this.fb.nonNullable.group({ search: '', status: '' });
  readonly requestForm = this.fb.group({
    attendanceDate: ['', Validators.required], type: ['Missing Check-in' as CorrectionType, Validators.required],
    requestedCheckIn: [''], requestedCheckOut: [''], requestedWorkMode: [null as WorkMode | null], requestedBreakMinutes: [null as number | null], requestedNotes: [''],
    reason: ['', [Validators.required, Validators.minLength(12)]], attachmentName: [null as string | null],
  });
  readonly reviewForm = this.fb.nonNullable.group({ comment: '' });
  private toastId: ReturnType<typeof setTimeout> | null = null;
  private requestedRequestId: string | null = null;

  ngOnInit(): void {
    const requestedScope = this.route.snapshot.queryParamMap.get('scope');
    this.requestedRequestId = this.route.snapshot.queryParamMap.get('requestId');
    if (requestedScope === 'pending' && this.can('attendance.approve_correction')) this.activeTab.set('pending');
    else if (requestedScope === 'reviewed' && this.can('attendance.approve_correction')) this.activeTab.set('reviewed');
    else if (!this.can('attendance.request_correction') && this.can('attendance.approve_correction')) this.activeTab.set('pending');
    if (this.can('attendance.request_correction')) this.refreshMinePending();
    this.loadRequests();
    this.filterForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadRequests());
  }
  ngOnDestroy(): void { if (this.toastId) clearTimeout(this.toastId); }
  can(permission: string): boolean { return this.permissions.has(permission); }
  get pendingCount(): number { return this.requests().filter((item) => item.status === 'Pending').length; }
  setTab(tab: CorrectionFilter['scope']): void { this.activeTab.set(tab); this.selected.set(null); this.loadRequests(); }
  loadRequests(): void {
    this.loading.set(true); this.error.set('');
    const filter: CorrectionFilter = { scope: this.activeTab(), search: this.filterForm.controls.search.value, status: this.filterForm.controls.status.value as CorrectionFilter['status'], page: 1, limit: 50 };
    this.service.getCorrectionRequests(filter).pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => { const requests = result.requests.map((request) => ({ ...request, isMine: request.isMine || this.activeTab() === 'mine' })); this.requests.set(requests); if (this.requestedRequestId) { const requested = requests.find((item) => item.id === this.requestedRequestId); this.requestedRequestId = null; if (requested) this.openDetails(requested); } }, error: (error: HttpErrorResponse) => this.error.set(this.errorMessage(error, 'Correction requests could not be loaded.')),
    });
  }
  openRequestDialog(): void { this.requestForm.reset({ attendanceDate: '', type: 'Missing Check-in', requestedCheckIn: '', requestedCheckOut: '', requestedWorkMode: null, requestedBreakMinutes: null, requestedNotes: '', reason: '', attachmentName: null }); this.requestDialog.set(true); }
  closeRequestDialog(): void { if (!this.saving()) this.requestDialog.set(false); }
  onFile(event: Event): void { this.requestForm.controls.attachmentName.setValue((event.target as HTMLInputElement).files?.[0]?.name || null); }
  typeRequires(value: 'checkin' | 'checkout' | 'mode'): boolean {
    const type = this.requestForm.controls.type.value;
    return value === 'checkin' ? type === 'Missing Check-in' || type === 'Incorrect Check-in' : value === 'checkout' ? type === 'Missing Checkout' || type === 'Incorrect Checkout' : type === 'Incorrect Work Mode';
  }
  submitRequest(): void {
    if (!this.can('attendance.request_correction') || this.saving()) return;
    if (this.requestForm.invalid) { this.requestForm.markAllAsTouched(); this.notify('error','Please complete all required correction-request fields.'); return; }
    const value = this.requestForm.getRawValue();
    const missingRequiredValue =
      ((value.type === 'Missing Check-in' || value.type === 'Incorrect Check-in') && !value.requestedCheckIn) ||
      ((value.type === 'Missing Checkout' || value.type === 'Incorrect Checkout') && !value.requestedCheckOut) ||
      (value.type === 'Incorrect Work Mode' && !value.requestedWorkMode) ||
      (value.type === 'Incorrect Break Duration' && value.requestedBreakMinutes === null) ||
      (value.type === 'Other' && !value.requestedNotes?.trim());
    if (missingRequiredValue) { this.notify('error', 'Complete the requested correction value.'); return; }
    if (this.hasPendingForDate(value.attendanceDate || '')) { this.notify('error', 'A pending correction request already exists.'); return; }
    this.saving.set(true);
    this.service.createCorrectionRequest({ attendanceDate: value.attendanceDate || '', type: value.type || 'Other', requestedCheckIn: value.requestedCheckIn || null, requestedCheckOut: value.requestedCheckOut || null, requestedWorkMode: value.requestedWorkMode, requestedBreakMinutes: value.requestedBreakMinutes, requestedNotes: value.requestedNotes || null, reason: value.reason || '', attachmentId: null }).pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => { this.requestDialog.set(false); this.setTab('mine'); this.refreshMinePending(); this.notify('success', result.status === 202 ? 'Attendance correction submitted and is waiting for approval.' : result.message); },
      error: (error: HttpErrorResponse) => this.notify('error', this.submissionErrorMessage(error)),
    });
  }
  openDetails(request: AttendanceCorrectionRequest): void { this.reviewMode.set(null); this.service.getCorrectionRequestById(request.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (detail) => this.selected.set({ ...detail, isMine: detail.isMine || request.isMine }), error: (error: HttpErrorResponse) => this.notify('error', this.errorMessage(error, 'Request details could not be loaded.')) }); }
  closeDetails(): void { if (!this.saving()) { this.selected.set(null); this.reviewMode.set(null); } }
  openReview(mode: 'approve' | 'reject'): void { this.reviewForm.reset(); this.reviewMode.set(mode); }
  confirmReview(): void {
    if (!this.can('attendance.approve_correction') || this.saving()) return;
    const request = this.selected(); const mode = this.reviewMode(); if (!request || !mode) return;
    const comment = this.reviewForm.controls.comment.value.trim();
    if (mode === 'reject' && !comment) { this.reviewForm.controls.comment.setErrors({ required: true }); this.notify('error','A rejection reason is required.'); return; }
    this.saving.set(true);
    const action = mode === 'approve' ? this.service.approveCorrectionRequest(request.id, comment) : this.service.rejectCorrectionRequest(request.id, comment);
    action.pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => { this.selected.set(result.data); this.reviewMode.set(null); this.notify('success', result.message); this.loadRequests(); this.refreshMinePending(); this.service.notifyAttendanceChanged(); },
      error: (error: HttpErrorResponse) => this.notify('error', this.reviewErrorMessage(error)),
    });
  }
  cancelRequest(request: AttendanceCorrectionRequest): void {
    if (!request.isMine || request.status !== 'Pending' || this.saving()) return;
    this.saving.set(true); this.service.cancelCorrectionRequest(request.id).pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => { this.selected.set(null); this.notify('success', result.message); this.loadRequests(); this.refreshMinePending(); }, error: (error: HttpErrorResponse) => this.notify('error', this.errorMessage(error, 'Request could not be cancelled.')),
    });
  }
  hasPendingForDate(date: string): boolean { return this.minePending().some((request) => request.status === 'Pending' && this.dateKey(request.attendanceDate) === this.dateKey(date)); }
  comparisonLines(value: string): Array<{ label: string; value: string }> {
    if (!value || value === 'Not available') return [{ label: 'Details', value: 'Not available' }];
    const labels: Record<string, string> = { checkInAt: 'Check in', checkOutAt: 'Check out', workMode: 'Work mode', totalBreakMinutes: 'Break duration', status: 'Status', remarks: 'Remarks', checkIn: 'Check in', checkOut: 'Check out' };
    return value.split(' · ').map((part) => {
      const separator = part.indexOf(':');
      if (separator < 0) return { label: 'Value', value: part };
      const key = part.slice(0, separator).trim(); const raw = part.slice(separator + 1).trim();
      const timestamp = /^\d{4}-\d{2}-\d{2}T/.test(raw) ? new Date(raw) : null;
      const formatted = timestamp && Number.isFinite(timestamp.getTime())
        ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)
        : key === 'totalBreakMinutes' ? `${raw || '0'} min` : raw;
      return { label: labels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase()), value: formatted || '—' };
    });
  }
  private refreshMinePending(): void {
    if (!this.can('attendance.request_correction')) return;
    this.service.getCorrectionRequests({ scope: 'mine', search: '', status: 'Pending', page: 1, limit: 100 }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => this.minePending.set(result.requests.filter((request) => request.status === 'Pending')),
      error: () => this.minePending.set([]),
    });
  }
  private notify(type: 'success' | 'error', message: string): void { if(type==='success')void this.alerts.success('Attendance request updated',message);else void this.alerts.error('Attendance request failed',message); }
  private errorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.message === 'string') return error.error.message;
    if (error.status === 403) return 'You do not have permission to perform this attendance action.';
    if (error.status === 409) return 'The correction request conflicts with its current workflow state.';
    if (error.status === 422) return 'The requested attendance values are invalid.';
    return fallback;
  }
  private submissionErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error?.message === 'string') return error.error.message;
    return error.status === 409 ? 'A pending correction request already exists.' : this.errorMessage(error, 'The request could not be submitted.');
  }
  private reviewErrorMessage(error: HttpErrorResponse): string {
    if (typeof error.error?.message === 'string') return error.error.message;
    return error.status === 409 ? 'This correction request has already been reviewed.' : this.errorMessage(error, 'Review could not be completed.');
  }
  private dateKey(value: string): string { return value ? value.slice(0, 10) : ''; }
}
