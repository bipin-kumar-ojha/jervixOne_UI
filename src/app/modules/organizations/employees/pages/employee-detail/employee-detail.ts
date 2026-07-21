import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EmployeesService } from '../../employees.service';
import { DepartmentsService } from '../../../departments/departments.service';
import { DesignationService } from '../../../designations/designations.service';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { EmployeeCreate } from '../employee-create/employee-create';
import { applyDefaultAvatar, getAvatarUrl } from '../../../../../core/utils/avatar.util';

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
}
