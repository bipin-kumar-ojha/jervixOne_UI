import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EmployeesService } from '../../employees.service';
import { DepartmentsService } from '../../../departments/departments.service';
import { DesignationService } from '../../../designations/designations.service';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { EmployeeCreate } from '../employee-create/employee-create';
import { applyDefaultAvatar, getAvatarUrl } from '../../../../../core/utils/avatar.util';
import { PermissionService } from '../../../../../core/services/permission.service';
import { AlertService } from '../../../../../core/services/alert.service';

@Component({
  selector: 'app-employee-detail',
  standalone: true,
  imports: [CommonModule, MatTabsModule, RouterModule, EmployeeCreate],
  templateUrl: './employee-detail.html',
  styleUrl: './employee-detail.scss'
})
export class EmployeeDetail implements OnInit {

  private route = inject(ActivatedRoute);
  private service = inject(EmployeesService);
  private departmentService = inject(DepartmentsService);
  private designationService = inject(DesignationService);
  private permissions = inject(PermissionService);
  private alerts = inject(AlertService);

  employee = signal<any>(null);
  loading = signal(true);
  showEditEmployee = signal(false);


  mainTabIndex = signal(0);

  ngOnInit() {
    this.loadEmployee();
  }

  loadEmployee() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.loading.set(true);
    this.service.getEmployeeById(id).subscribe({
      next: (res) => {
        const emp = res.data;
        this.employee.set(emp);


        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openEditEmployee() {
    if (!this.canEdit()) return;
    this.showEditEmployee.set(true);
  }

  closeEditEmployee() {
    this.showEditEmployee.set(false);
  }

  onEmployeeUpdated() {
    this.showEditEmployee.set(false);
    this.loadEmployee();
  }

  avatarUrl(): string {
    return getAvatarUrl(this.employee());
  }

  useDefaultAvatar(event: Event): void {
    applyDefaultAvatar(event, this.employee()?.gender);
  }

  canEdit(): boolean { return this.permissions.has('employee.update'); }
  canViewSensitive(): boolean { return this.permissions.has('employee.view.sensitive'); }
  canUpdateStatus(): boolean { return this.permissions.has('employee.status.update'); }
  isActive(): boolean { return String(this.employee()?.status || 'active').toLowerCase() === 'active'; }
  referenceName(value: any): string { return typeof value === 'string' ? value : value?.name || 'Not assigned'; }
  salaryStatusLabel(): string { return ({ not_assigned:'Not assigned',active:'Active',on_hold:'On hold' } as Record<string,string>)[this.employee()?.salaryStatus] || 'Not assigned'; }
  isMasked(value: unknown): boolean { return typeof value === 'string' && /[*xX]/.test(value); }
  hasSensitiveInformation(): boolean {
    const employee = this.employee();
    return this.canViewSensitive() && !!employee && [employee.pan,employee.aadhaar,employee.accountNumber].some((value) => value !== undefined && value !== null && value !== '');
  }

  async changeStatus(): Promise<void> {
    if (!this.canUpdateStatus() || !this.employee()) return;
    const active = this.isActive();
    let reason = '';
    if (active) {
      if (!await this.alerts.confirm('Deactivate employee?', 'Login access will be disabled. Historical records and the profile image will be preserved, and this employee can be reactivated later.', 'Deactivate')) return;
      const entered = await this.alerts.prompt('Reason for deactivation', 'Enter the reason for deactivation');
      if (entered === null) return;
      reason = entered;
    } else if (!await this.alerts.confirm('Reactivate employee?', 'Login access will be restored without changing payroll eligibility.', 'Reactivate')) return;
    this.service.updateEmployeeStatus(this.employee()._id, active ? 'inactive' : 'active', reason).subscribe({
      next: (response) => { this.loadEmployee(); void this.alerts.success(response?.message || `Employee ${active ? 'deactivated' : 'reactivated'}`); },
      error: (error) => void this.alerts.error('Status update failed', this.alerts.messageFrom(error, 'Unable to update employee status.')),
    });
  }
}
