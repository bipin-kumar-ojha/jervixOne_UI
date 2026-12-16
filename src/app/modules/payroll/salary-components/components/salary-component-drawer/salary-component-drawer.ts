import { CommonModule } from '@angular/common';
import { Component, HostListener, OnChanges, SimpleChanges, ViewChild, inject, input, output, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AlertService } from '../../../../../core/services/alert.service';
import { PermissionService } from '../../../../../core/services/permission.service';
import { SalaryComponent, SalaryComponentDrawerMode, SalaryComponentOption, SALARY_COMPONENT_PERMISSIONS } from '../../models/salary-component.model';
import { SalaryComponentsService } from '../../services/salary-components.service';
import { SalaryComponentForm } from '../salary-component-form/salary-component-form';
import { SalaryStatusChip } from '../status-chip/status-chip';

@Component({ selector: 'app-salary-component-drawer', standalone: true, imports: [CommonModule, SalaryComponentForm, SalaryStatusChip], templateUrl: './salary-component-drawer.html', styleUrl: './salary-component-drawer.scss' })
export class SalaryComponentDrawer implements OnChanges {
  readonly open = input(false); readonly mode = input<SalaryComponentDrawerMode>('view'); readonly componentId = input<string>(); readonly seed = input<SalaryComponent | null>(null);
  readonly closed = output<void>(); readonly saved = output<SalaryComponent>(); readonly modeChanged = output<SalaryComponentDrawerMode>();
  @ViewChild(SalaryComponentForm) formComponent?: SalaryComponentForm;
  private readonly service = inject(SalaryComponentsService); private readonly alerts = inject(AlertService); private readonly permissions = inject(PermissionService);
  readonly component = signal<SalaryComponent | null>(null); readonly options = signal<SalaryComponentOption[]>([]); readonly loading = signal(false); readonly saving = signal(false); readonly valid = signal(false);
  readonly permissionKeys = SALARY_COMPONENT_PERMISSIONS;

  ngOnChanges(changes: SimpleChanges): void { if ((changes['open'] || changes['componentId'] || changes['mode']) && this.open()) this.initialize(); }
  can(permission: string): boolean { return this.permissions.has(permission); }
  title(): string { return this.mode() === 'create' ? 'Create Salary Component' : this.mode() === 'edit' ? 'Edit Salary Component' : 'Salary Component Details'; }
  subtitle(): string { return this.mode() === 'create' ? 'Add a reusable payroll earning, deduction or employer contribution.' : this.mode() === 'edit' ? 'Update configuration without changing historical payroll data.' : 'Review configuration, behaviour and audit information.'; }
  @HostListener('document:keydown.escape') onEscape(): void { if (this.open()) void this.requestClose(); }
  async requestClose(): Promise<void> {
    if (this.saving()) return;
    if (this.mode() !== 'view' && this.formComponent?.form.dirty) {
      const discard = await this.alerts.confirm('Discard unsaved changes?', 'Your changes have not been saved.', 'Discard Changes');
      if (!discard) return;
    }
    this.closed.emit();
  }
  edit(): void { if (this.can(this.permissionKeys.update)) this.modeChanged.emit('edit'); }
  submit(): void {
    if (this.saving() || !this.formComponent) return;
    const payload = this.formComponent.getPayload(); if (!payload) { void this.alerts.warning('Check required fields', 'Please correct the highlighted values before continuing.'); return; }
    this.saving.set(true); const current = this.component();
    const request = this.mode() === 'create' ? this.service.create(payload) : this.service.update(current!.id, current?.isSystemDefined ? this.formComponent.systemPayload(payload) : payload);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({ next: (response) => { this.formComponent?.markPristine(); void this.alerts.success(this.mode() === 'create' ? 'Component created' : 'Changes saved', response.message || 'Salary component saved successfully.'); this.saved.emit(response.data); }, error: (error) => { this.mapErrors(error); void this.alerts.error('Unable to save component', this.alerts.messageFrom(error, 'Please try again.')); } });
  }
  private initialize(): void {
    this.component.set(this.seed()); this.valid.set(this.mode() === 'view');
    if (this.mode() !== 'view') this.service.options().subscribe({ next: (items) => this.options.set(items), error: () => this.options.set([]) });
    const id = this.componentId(); if (!id) return;
    this.loading.set(true); this.service.get(id).pipe(finalize(() => this.loading.set(false))).subscribe({ next: (item) => this.component.set(item), error: (error) => { void this.alerts.error('Unable to load component', this.alerts.messageFrom(error, 'The component details could not be loaded.')); this.closed.emit(); } });
  }
  private mapErrors(error: any): void { const errors = error?.error?.errors; if (!Array.isArray(errors) || !this.formComponent) return; errors.forEach((item: { field?: string; message?: string }) => { const control = this.formComponent?.form.get(item.field || ''); if (control) control.setErrors({ server: item.message || true }); }); }
}
