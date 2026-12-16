import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { PermissionService } from '../../../../core/services/permission.service';
import { AlertService } from '../../../../core/services/alert.service';
import { Employee } from '../../../organizations/employees/employee.model';
import { EmployeesService } from '../../../organizations/employees/employees.service';
import { AttendanceStatus, ManualAttendancePayload, WorkMode } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({ selector: 'app-manual-attendance', standalone: true, imports: [CommonModule, RouterModule, ReactiveFormsModule], templateUrl: './manual-attendance.html', styleUrls: ['./manual-attendance.scss', './manual-attendance-fixes.scss', '../../attendance-responsive.scss'] })
export class ManualAttendance {
  private fb = inject(FormBuilder); private service = inject(AttendanceService); private employeeService = inject(EmployeesService); private permissions = inject(PermissionService); private alerts=inject(AlertService); private destroyRef = inject(DestroyRef);
  readonly employees = signal<Employee[]>([]); readonly saving = signal(false); readonly notice = signal<{ type: 'success' | 'error'; message: string } | null>(null); readonly conflictId = signal<string | null>(null);
  readonly statuses: AttendanceStatus[] = ['Present', 'Half Day', 'Short Hours', 'Absent', 'Leave', 'Holiday', 'Weekend', 'Incomplete']; readonly workModes: WorkMode[] = ['Office', 'Work From Home', 'Hybrid', 'Field'];
  readonly form = this.fb.nonNullable.group({ employeeId: ['', Validators.required], attendanceDate: [this.today(), [Validators.required, this.notFuture]], status: ['Present' as AttendanceStatus, Validators.required], checkInTime: [''], checkOutTime: [''], workMode: ['Office' as WorkMode], remarks: ['', Validators.maxLength(2000)], manualUpdateReason: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(1000)]] }, { validators: this.timeOrder });
  constructor() { if (this.permissions.has('attendance.manual.create')) this.employeeService.getEmployees().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (items) => this.employees.set(items), error: () => this.show('error', 'Employees could not be loaded.') }); }
  can(permission: string): boolean { return this.permissions.has(permission); }
  selectedEmployee(): Employee | null { const id = this.form.controls.employeeId.value; return this.employees().find((employee) => employee._id === id) || null; }
  initials(name: string): string { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase(); }
  submit(): void { if (!this.can('attendance.manual.create') || this.saving()) return; this.form.markAllAsTouched(); if (this.form.invalid) return; const value = this.form.getRawValue(); const payload: ManualAttendancePayload = { employeeId: value.employeeId, attendanceDate: value.attendanceDate, status: value.status, workMode: value.workMode, remarks: value.remarks || undefined, manualUpdateReason: value.manualUpdateReason, checkInAt: this.iso(value.attendanceDate, value.checkInTime), checkOutAt: this.iso(value.attendanceDate, value.checkOutTime) }; this.saving.set(true); this.service.createManualAttendance(payload).pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({ next: (result) => { this.show('success', result.message); this.service.notifyAttendanceChanged(); this.form.reset({ employeeId: '', attendanceDate: this.today(), status: 'Present', checkInTime: '', checkOutTime: '', workMode: 'Office', remarks: '', manualUpdateReason: '' }); }, error: (error: HttpErrorResponse) => { if (error.status === 409) this.conflictId.set(error.error?.data?.id || null); this.show('error', this.errorMessage(error)); } }); }
  private iso(date: string, time: string): string | null { return time ? new Date(`${date}T${time}:00`).toISOString() : null; }
  private today(): string { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  private notFuture(control: AbstractControl): ValidationErrors | null { return control.value && control.value > new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) ? { future: true } : null; }
  private timeOrder(group: AbstractControl): ValidationErrors | null { const start = group.get('checkInTime')?.value; const end = group.get('checkOutTime')?.value; return start && end && end < start ? { timeOrder: true } : null; }
  private show(type: 'success' | 'error', message: string): void { if(type==='success')void this.alerts.success('Attendance saved',message);else void this.alerts.error('Attendance could not be saved',message); }
  private errorMessage(error: HttpErrorResponse): string { if (typeof error.error?.message === 'string') return error.error.message; return ({ 401: 'Please sign in again.', 403: 'You do not have permission to create manual attendance.', 404: 'The selected employee was not found.', 409: 'Attendance already exists. Open the existing record to update it.', 422: 'Please correct the invalid attendance values.' } as Record<number, string>)[error.status] || 'Manual attendance could not be saved.'; }
}
