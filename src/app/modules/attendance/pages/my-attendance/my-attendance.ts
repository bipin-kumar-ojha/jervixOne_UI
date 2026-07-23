import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { Observable } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { AttendanceActionResult, AttendanceCorrectionRequest, AttendanceHistory, AttendanceSettings, MonthlyAttendanceDay, MonthlyAttendanceSummary, MyAttendance, WorkMode } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({ selector: 'app-my-attendance', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterModule], templateUrl: './my-attendance.html', styleUrl: './my-attendance.scss' })
export class MyAttendancePage implements OnInit, OnDestroy {
  private service = inject(AttendanceService);
  private permissions = inject(PermissionService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  readonly now = signal(new Date());
  readonly loading = signal(true);
  readonly actionLoading = signal(false);
  readonly attendance = signal<MyAttendance | null>(null);
  readonly history = signal<AttendanceHistory[]>([]);
  readonly pendingCorrections = signal<AttendanceCorrectionRequest[]>([]);
  readonly calendar = signal<MonthlyAttendanceDay[]>([]);
  readonly settings = signal<AttendanceSettings | null>(null);
  readonly historySummary = signal<MonthlyAttendanceSummary | null>(null);
  readonly dialog = signal<'checkin' | 'checkout' | null>(null);
  readonly toast = signal<{ type: 'success' | 'error'; message: string } | null>(null);
  readonly month = signal(this.localMonth(new Date()));
  readonly workModes: WorkMode[] = ['Office', 'Work From Home', 'Remote', 'Client Location'];
  readonly checkInForm = this.fb.nonNullable.group({ workMode: 'Office' as WorkMode, note: '' });
  readonly checkOutForm = this.fb.nonNullable.group({ note: ['', Validators.maxLength(300)] });
  readonly monthlySummary = computed(() => {
    const items = this.calendar(); const summary = this.historySummary();
    return [
      { label: 'Present Days', value: summary?.presentDays ?? items.filter((item) => item.status === 'Present' || item.status === 'Late').length },
      { label: 'Absent Days', value: summary?.absentDays ?? items.filter((item) => item.status === 'Absent').length },
      { label: 'Leave Days', value: summary?.leaveDays ?? items.filter((item) => item.status === 'On Leave').length },
      { label: 'Late Count', value: summary?.lateCount ?? items.filter((item) => item.status === 'Late').length },
      { label: 'Total Working', value: this.formatMinutes(summary?.totalWorkingMinutes || 0) },
      { label: 'Daily Average', value: this.formatMinutes(summary?.averageWorkingMinutes || 0) },
    ];
  });
  readonly totalBreakMinutes = computed(() => {
    const attendance = this.attendance(); if (!attendance) return 0;
    return attendance.breaks.reduce((total, item) => total + (item.endedAt ? item.durationMinutes : Math.max(0, Math.floor((this.now().getTime() - new Date(item.startedAt).getTime()) / 60000))), 0);
  });
  readonly workingMinutes = computed(() => {
    const value = this.attendance(); if (!value?.checkIn) return 0;
    const end = value.checkOut ? new Date(value.checkOut).getTime() : this.now().getTime();
    return Math.max(0, Math.floor((end - new Date(value.checkIn).getTime()) / 60000) - this.totalBreakMinutes());
  });
  readonly greeting = computed(() => this.now().getHours() < 12 ? 'Good morning' : this.now().getHours() < 17 ? 'Good afternoon' : 'Good evening');
  readonly calendarCells = computed(() => {
    const items = this.calendar(); if (!items.length) return [];
    const leading = new Date(`${items[0].date}T12:00:00`).getDay();
    return [...Array.from({ length: leading }, () => null), ...items];
  });
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private toastId: ReturnType<typeof setTimeout> | null = null;
  private serverOffsetMs = 0;
  firstName = 'there';

  ngOnInit(): void {
    this.firstName = this.auth.getUser()?.name?.split(/\s+/)[0] || 'there';
    this.loadAttendance(); this.loadHistory(); this.loadCorrections();
    this.service.getAttendanceSettings().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((settings) => this.settings.set(settings));
    this.intervalId = setInterval(() => this.now.set(new Date(Date.now() + this.serverOffsetMs)), 1000);
    this.service.attendanceChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => { this.loadAttendance(); this.loadHistory(); this.loadCorrections(); });
  }
  ngOnDestroy(): void { if (this.intervalId) clearInterval(this.intervalId); if (this.toastId) clearTimeout(this.toastId); }
  can(permission: string): boolean { return this.permissions.has(permission); }

  loadAttendance(): void {
    this.loading.set(true);
    this.service.getMyAttendance().pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (value) => { this.syncServerTime(value); this.attendance.set(value); }, error: (error: HttpErrorResponse) => this.notify('error', this.errorMessage(error, 'Your attendance could not be loaded.')),
    });
  }
  loadHistory(): void {
    this.service.getMyAttendanceHistory(this.month()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (value) => { this.history.set(value.history); this.calendar.set(value.calendar); this.historySummary.set(value.summary); },
      error: (error: HttpErrorResponse) => this.notify('error', this.errorMessage(error, 'Attendance history could not be loaded.')),
    });
  }
  loadCorrections(): void {
    if (!this.can('attendance.request_correction')) return;
    this.service.getCorrectionRequests({ scope: 'mine', search: '', status: 'Pending', page: 1, limit: 100 }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => this.pendingCorrections.set(result.requests.filter((request) => request.status === 'Pending')),
      error: (error: HttpErrorResponse) => { this.pendingCorrections.set([]); if (error.status === 403) this.notify('error', this.errorMessage(error, 'Correction requests could not be loaded.')); },
    });
  }
  changeMonth(event: Event): void { this.month.set((event.target as HTMLInputElement).value); this.loadHistory(); }
  openDialog(type: 'checkin' | 'checkout'): void { this.dialog.set(type); }
  closeDialog(): void { if (!this.actionLoading()) this.dialog.set(null); }

  confirmCheckIn(): void {
    if (!this.can('attendance.checkin')) return;
    this.runAction(this.service.checkIn(this.checkInForm.getRawValue()));
  }
  startBreak(): void {
    if (!this.can('attendance.break')) return;
    this.runAction(this.service.startBreak());
  }
  endBreak(): void {
    if (!this.can('attendance.break')) return;
    this.runAction(this.service.endBreak());
  }
  confirmCheckOut(): void {
    if (!this.can('attendance.checkout')) return;
    this.runAction(this.service.checkOut(this.checkOutForm.getRawValue()));
  }
  formatMinutes(value: number): string { return `${Math.floor(value / 60)}h ${value % 60}m`; }
  statusCode(status: string): string { return ({ Present: 'P', Late: 'P', Absent: 'A', 'On Leave': 'L', 'Half Day': 'HD', 'Weekly Off': 'WO', Holiday: 'H' } as Record<string, string>)[status] || 'P'; }
  stateLabel(state: MyAttendance['state']): string { return ({ 'not-checked-in': 'Not checked in', working: 'Working', 'on-break': 'On break', 'checked-out': 'Checked out' })[state]; }
  pendingFor(item: AttendanceHistory): AttendanceCorrectionRequest | null {
    return item.pendingCorrection || this.pendingCorrections().find((request) => this.dateKey(request.attendanceDate) === this.dateKey(item.date)) || null;
  }

  private runAction(request: Observable<AttendanceActionResult<MyAttendance>>): void {
    this.actionLoading.set(true);
    request.pipe(finalize(() => this.actionLoading.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => { this.syncServerTime(result.data); this.attendance.set(result.data); this.dialog.set(null); this.notify('success', result.message); },
      error: (error: HttpErrorResponse) => { this.notify('error', this.errorMessage(error, 'The attendance action could not be completed.')); if (error.status === 409) this.loadAttendance(); },
    });
  }
  private notify(type: 'success' | 'error', message: string): void {
    if (this.toastId) clearTimeout(this.toastId); this.toast.set({ type, message }); this.toastId = setTimeout(() => this.toast.set(null), 3600);
  }
  private syncServerTime(value: MyAttendance): void { const serverTime = new Date(value.serverCurrentTime).getTime(); if (Number.isFinite(serverTime)) { this.serverOffsetMs = serverTime - Date.now(); this.now.set(new Date(serverTime)); } }
  private errorMessage(error: HttpErrorResponse, fallback: string): string { return typeof error.error?.message === 'string' ? error.error.message : fallback; }
  private dateKey(value: string): string { return value ? value.slice(0, 10) : ''; }
  private localMonth(date: Date): string { const offset = date.getTimezoneOffset(); return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 7); }
}
