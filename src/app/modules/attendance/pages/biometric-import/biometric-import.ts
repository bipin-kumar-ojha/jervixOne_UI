import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { PermissionService } from '../../../../core/services/permission.service';
import { AlertService } from '../../../../core/services/alert.service';
import { BiometricImportBatch, BiometricPreview } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({ selector: 'app-biometric-import', standalone: true, imports: [CommonModule, RouterModule], templateUrl: './biometric-import.html', styleUrls: ['./biometric-import.scss', '../../attendance-responsive.scss'] })
export class BiometricImport {
  private service = inject(AttendanceService); private permissions = inject(PermissionService); private alerts=inject(AlertService); private destroyRef = inject(DestroyRef);
  readonly file = signal<File | null>(null); readonly preview = signal<BiometricPreview | null>(null); readonly result = signal<BiometricImportBatch | null>(null); readonly loading = signal(false); readonly conflictAction = signal<'skip' | 'replace'>('skip'); readonly notice = signal<string | null>(null);
  can(permission: string): boolean { return this.permissions.has(permission); }
  choose(event: Event): void { const file = (event.target as HTMLInputElement).files?.[0] || null; this.preview.set(null); this.result.set(null); this.notice.set(null); if (!file) return; if (!file.name.toLowerCase().endsWith('.csv') || file.size > 2 * 1024 * 1024) { void this.alerts.error('Invalid biometric file','Choose a CSV file no larger than 2 MB.'); return; } this.file.set(file); }
  previewFile(): void { const file = this.file(); if (!file || this.loading() || !this.can('attendance.biometric.import')) return; this.loading.set(true); this.service.previewBiometric(file).pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({ next: (value) => {this.preview.set(value);void this.alerts.success('Preview ready','The biometric file was validated successfully.');}, error: (error: HttpErrorResponse) => void this.alerts.error('CSV preview failed',this.alerts.messageFrom(error,'The biometric file could not be previewed.')) }); }
  setConflict(value: 'skip' | 'replace'): void { if (value === 'replace' && !this.can('attendance.biometric.replace')) return; this.conflictAction.set(value); }
  importFile(): void { const file = this.file(); if (!file || !this.preview() || this.loading()) return; this.loading.set(true); this.service.importBiometric(file, this.conflictAction()).pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({ next: (value) => { this.result.set(value.data); void this.alerts.success('Biometric import completed',value.message); this.service.notifyAttendanceChanged(); }, error: (error: HttpErrorResponse) => void this.alerts.error('CSV import failed',this.alerts.messageFrom(error,'Biometric attendance could not be imported.')) }); }
  downloadTemplate(): void { const blob = new Blob(['employeeCode,date,checkIn,checkOut\nEMP001,2026-08-01,09:30,18:30\n'], { type: 'text/csv' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'attendance-biometric-template.csv'; link.click(); URL.revokeObjectURL(link.href); }
}
