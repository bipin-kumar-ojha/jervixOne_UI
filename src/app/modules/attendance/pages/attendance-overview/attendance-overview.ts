import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PermissionService } from '../../../../core/services/permission.service';
import { AlertService } from '../../../../core/services/alert.service';
import { DepartmentsService } from '../../../organizations/departments/departments.service';
import { TeamsService } from '../../../organizations/teams/teams.service';
import { AttendanceCorrectionRequest, AttendanceFilter, AttendanceRecord, AttendanceSummary } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-attendance-overview',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './attendance-overview.html',
  styleUrls: ['./attendance-overview.scss', './attendance-edit.scss', './attendance-details.scss', './attendance-overview-layout.scss', '../../attendance-responsive.scss'],
})
export class AttendanceOverview implements OnInit {
  private service = inject(AttendanceService);
  private departmentsService = inject(DepartmentsService);
  private teamsService = inject(TeamsService);
  private permissionService = inject(PermissionService);
  private alerts = inject(AlertService);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  readonly today = new Date();
  readonly pageSize = 5;
  readonly loading = signal(true);
  readonly error = signal('');
  readonly summary = signal<AttendanceSummary | null>(null);
  readonly animatedSummary = signal<AttendanceSummary | null>(null);
  readonly records = signal<AttendanceRecord[]>([]);
  readonly pendingCorrections = signal<AttendanceCorrectionRequest[]>([]);
  readonly notice = signal<{ type: 'success' | 'error'; message: string } | null>(null);
  readonly totalRecords = signal(0);
  readonly serverPages = signal(1);
  readonly selectedRecord = signal<AttendanceRecord | null>(null);
  readonly editRecord = signal<AttendanceRecord | null>(null);
  readonly editSaving = signal(false);
  readonly currentPage = signal(1);
  readonly filtersOpen = signal(false);
  readonly departments = signal<{ id: string; label: string }[]>([]);
  readonly teams = signal<{ id: string; label: string }[]>([]);
  readonly statuses = ['Present', 'Absent', 'Late', 'Half Day', 'On Leave', 'Weekly Off', 'Holiday', 'Missing Checkout'];
  readonly workModes = ['Office', 'Work From Home', 'Remote', 'Client Location'];
  readonly filterForm = this.fb.nonNullable.group({
    search: '', date: this.localDate(this.today), department: '', team: '', status: '', workMode: '',
    sortBy: 'employee' as AttendanceFilter['sortBy'], sortDirection: 'asc' as AttendanceFilter['sortDirection'],
  });
  readonly editForm = this.fb.nonNullable.group({
    checkInAt: '', checkOutAt: '', workMode: 'Office' as AttendanceRecord['workMode'], notes: '',
    totalBreakMinutes: 0, manualUpdateReason: ['', [Validators.required, Validators.minLength(8)]],
  });
  readonly totalPages = computed(() => this.serverPages());
  readonly summaryCards = computed(() => {
    const value = this.animatedSummary();
    return [
      { label: 'Total Employees', value: value?.totalEmployees || 0, note: 'Organization headcount', icon: 'people' },
      { label: 'Present Today', value: value?.presentToday || 0, note: value ? `${Math.round(value.presentToday / value.totalEmployees * 100)}% attendance` : 'Loading', icon: 'present' },
      { label: 'Absent Today', value: value?.absentToday || 0, note: 'Not checked in today', icon: 'absent' },
      { label: 'Late Today', value: value?.lateToday || 0, note: 'After the grace period', icon: 'late' },
      { label: 'On Leave', value: value?.onLeave || 0, note: 'Approved leave today', icon: 'leave' },
      { label: 'Working Remotely', value: value?.workingRemotely || 0, note: 'WFH and remote', icon: 'remote' },
    ];
  });

  ngOnInit(): void {
    this.loadData(); this.loadFilterOptions();
    this.service.attendanceChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadData());
    this.filterForm.valueChanges.pipe(debounceTime(220), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.currentPage.set(1);
      this.loadData();
    });
  }

  can(permission: string): boolean { return this.permissionService.has(permission); }

  loadData(): void {
    this.loading.set(true); this.error.set('');
    this.loadPendingCorrections();
    this.service.getAttendanceSummary(this.requestFilters()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (summary) => { this.summary.set(summary); this.animateSummary(summary); },
      error: (error: HttpErrorResponse) => this.error.set(this.errorMessage(error, 'Attendance summary could not be loaded.')),
    });
    this.loadRecords();
  }

  loadRecords(): void {
    this.loading.set(true); this.error.set('');
    this.service.getAttendanceRecords(this.requestFilters()).pipe(
      finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef),
    ).subscribe({ next: (result) => { this.records.set(result.records); this.totalRecords.set(result.pagination.total); this.serverPages.set(result.pagination.pages); }, error: (error: HttpErrorResponse) => this.error.set(this.errorMessage(error, 'Attendance records could not be loaded.')) });
  }

  clearFilters(): void {
    this.filterForm.reset({ search: '', date: this.localDate(this.today), department: '', team: '', status: '', workMode: '', sortBy: 'employee', sortDirection: 'asc' });
  }

  setPage(page: number): void { this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages())); this.loadRecords(); }
  openDetails(record: AttendanceRecord): void {
    this.service.getAttendanceById(record.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (detail) => this.selectedRecord.set(detail), error: (error: HttpErrorResponse) => this.error.set(this.errorMessage(error, 'Attendance details could not be loaded.')) });
  }
  async approve(record: AttendanceRecord): Promise<void> { if(!this.can('attendance.approve'))return;const confirmed=await this.alerts.confirm('Approve attendance?',`Approve attendance for ${record.employeeName}?`,'Approve');if(!confirmed)return;this.service.approveAttendance(record.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next:result=>{void this.alerts.success('Attendance approved',result.message);this.loadData()},error:(error:HttpErrorResponse)=>void this.alerts.error('Approval failed',this.errorMessage(error,'Attendance approval failed.'))}); }
  async reject(record: AttendanceRecord): Promise<void> { if(!this.can('attendance.reject'))return;const reason=await this.alerts.prompt('Reject attendance',`Reason for rejecting ${record.employeeName}'s attendance:`);if(!reason)return;this.service.rejectAttendance(record.id,reason).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next:result=>{void this.alerts.success('Attendance rejected',result.message);this.loadData()},error:(error:HttpErrorResponse)=>void this.alerts.error('Rejection failed',this.errorMessage(error,'Attendance rejection failed.'))}); }
  closeDetails(): void { this.selectedRecord.set(null); }
  openEdit(record: AttendanceRecord): void {
    this.editRecord.set(record); this.editForm.reset({ checkInAt: this.toLocalDateTime(record.checkIn), checkOutAt: this.toLocalDateTime(record.checkOut), workMode: record.workMode, notes: record.notes, totalBreakMinutes: record.breakMinutes, manualUpdateReason: '' });
  }
  closeEdit(): void { if (!this.editSaving()) this.editRecord.set(null); }
  saveEdit(): void {
    if (!this.can('attendance.manual.update') || this.editSaving()) return;
    const record = this.editRecord(); if (!record || this.editForm.invalid) { this.editForm.markAllAsTouched(); return; }
    const value = this.editForm.getRawValue(); this.editSaving.set(true); this.error.set('');
    this.service.updateManualAttendance(record.id, { checkInAt: value.checkInAt ? new Date(value.checkInAt).toISOString() : undefined, checkOutAt: value.checkOutAt ? new Date(value.checkOutAt).toISOString() : undefined, workMode: (value.workMode || undefined) as import('../../models/attendance.model').WorkMode | undefined, remarks: value.notes, manualUpdateReason: value.manualUpdateReason }).pipe(finalize(() => this.editSaving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => {
        this.editRecord.set(null);
        void this.alerts.success(result.status===202?'Correction submitted':'Attendance updated',result.status === 202 ? 'Attendance correction submitted and is waiting for approval.' : result.message);
        this.loadData();
      },
      error: (error: HttpErrorResponse) => void this.alerts.error('Attendance update failed',this.errorMessage(error,'Attendance update failed.')),
    });
  }
  pendingFor(record: AttendanceRecord): AttendanceCorrectionRequest | null {
    return record.pendingCorrection || this.pendingCorrections().find((request) =>
      (request.attendanceId && request.attendanceId === record.id) ||
      (request.employeeId === record.employeeId && this.dateKey(request.attendanceDate) === this.dateKey(record.date))
    ) || null;
  }
  initials(name: string): string { return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(); }
  formatMinutes(value: number): string { const hours = Math.floor(value / 60); const minutes = value % 60; return hours ? `${hours}h ${minutes ? `${minutes}m` : ''}`.trim() : `${minutes}m`; }

  exportRecords(): void {
    this.service.exportAttendance(this.requestFilters()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (response) => {
      const disposition = response.headers.get('Content-Disposition') || ''; const match = /filename\*?=(?:UTF-8''|"?)([^";]+)/i.exec(disposition);
      const filename = match ? decodeURIComponent(match[1].replace(/"/g, '')) : `attendance-${this.localDate(this.today)}.csv`;
      const url = URL.createObjectURL(response.body || new Blob()); const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url);void this.alerts.success('Export ready',`${filename} was downloaded successfully.`);
    }, error: (error: HttpErrorResponse) => void this.alerts.error('Attendance export failed',this.errorMessage(error,'Attendance export failed.')) });
  }

  private requestFilters(): AttendanceFilter { const value = this.filterForm.getRawValue(); return { ...value, departmentId: value.department, teamId: value.team, status: value.status as AttendanceFilter['status'], workMode: value.workMode as AttendanceFilter['workMode'], page: this.currentPage(), limit: this.pageSize }; }
  private loadFilterOptions(): void {
    this.departmentsService.getDepartments().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (items) => this.departments.set((items || []).map((item) => ({ id: item._id, label: item.name }))), error: () => this.departments.set([]) });
    this.teamsService.getTeams().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (items) => this.teams.set((items || []).map((item) => ({ id: item._id, label: item.teamName }))), error: () => this.teams.set([]) });
  }
  private loadPendingCorrections(): void {
    const scope = this.can('attendance.approve_correction') ? 'pending' : this.can('attendance.request_correction') ? 'mine' : null;
    if (!scope) { this.pendingCorrections.set([]); return; }
    this.service.getCorrectionRequests({ scope, search: '', status: 'Pending', page: 1, limit: 100 }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => this.pendingCorrections.set(result.requests.filter((request) => request.status === 'Pending')),
      error: () => this.pendingCorrections.set([]),
    });
  }
  private errorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.message === 'string') return error.error.message;
    if (error.status === 403) return 'You do not have permission to perform this attendance action.';
    if (error.status === 409) return 'A pending correction request already exists or this request has already been reviewed.';
    if (error.status === 422) return 'The attendance values are invalid.';
    return fallback;
  }
  private dateKey(value: string): string { return value ? value.slice(0, 10) : ''; }
  private toLocalDateTime(value: string | null): string { if (!value) return ''; const date = new Date(value); const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000); return Number.isNaN(local.getTime()) ? '' : local.toISOString().slice(0, 16); }

  private localDate(date: Date): string {
    const offset = date.getTimezoneOffset(); return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
  }

  private animateSummary(target: AttendanceSummary): void {
    if (typeof requestAnimationFrame === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.animatedSummary.set(target);
      return;
    }
    const startedAt = performance.now();
    const tick = (time: number) => {
      const progress = Math.min(1, (time - startedAt) / 420);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.animatedSummary.set({
        totalEmployees: Math.round(target.totalEmployees * eased), presentToday: Math.round(target.presentToday * eased),
        absentToday: Math.round(target.absentToday * eased), lateToday: Math.round(target.lateToday * eased),
        onLeave: Math.round(target.onLeave * eased), workingRemotely: Math.round(target.workingRemotely * eased),
      });
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
