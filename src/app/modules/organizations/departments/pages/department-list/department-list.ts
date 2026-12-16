import { Component, OnInit, inject, signal } from '@angular/core';
import { DepartmentsService } from '../../departments.service';
import { Department } from '../../department.model';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DynamicFormModalComponent } from '../../../../../shared/dynamic-form-modal/dynamic-form-modal';
import { FormField } from '../../../../../core/models/form-field.model';
import { DepartmentCard } from '../../components/department-card/department-card';
import { AlertService } from '../../../../../core/services/alert.service';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [CommonModule, RouterModule, DynamicFormModalComponent, DepartmentCard],
  templateUrl: './department-list.html',
  styleUrl: './department-list.scss',
})
export class DepartmentList implements OnInit {
  private service = inject(DepartmentsService);
  private alerts = inject(AlertService);

  departments = signal<Department[]>([]);
  filteredDepartments = signal<Department[]>([]);
  loading = signal(false);
  showAddDepartment = signal(false);
  isEditMode = signal(false);
  editingDepartmentId = signal<string | null>(null);
  searchTerm = signal('');
  statusFilter = signal('');

  departmentFields: FormField[] = [
    {
      type: 'text',
      name: 'name',
      label: 'Department Name',
      placeholder: 'Enter Department Name',
      required: true
    },
    {
      type: 'textarea',
      name: 'description',
      label: 'Description',
      placeholder: 'Enter Department Description'
    },
    {
      type: 'select',
      name: 'status',
      label: 'Status',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' }
      ]
    }
  ];

  ngOnInit(): void {
    this.applyFilters();
    this.loading.set(false);
    this.loadDepartments();
  }

  loadDepartments() {
    this.loading.set(true);

    this.service.getDepartments().subscribe({
      next: (data) => {
        this.departments.set(data || []);
        this.applyFilters();
        this.loading.set(false);
      },
      error: () => {
        this.departments.set([]);
        this.loading.set(false);
      }
    });
  }

  openAddDepartmentModal() {
  this.isEditMode.set(false);
  this.editingDepartmentId.set(null);

  this.departmentFields = [...this.departmentFields]; // 🔥 REQUIRED FIX

  this.showAddDepartment.set(true);
}

  openEditDepartmentModal(dept: Department) {
    this.isEditMode.set(true);
    this.editingDepartmentId.set(dept._id);
    this.departmentFields = [...this.departmentFields];
    this.showAddDepartment.set(true);
  }

  closeAddDepartmentModal() {
    this.showAddDepartment.set(false);
    this.isEditMode.set(false);
    this.editingDepartmentId.set(null);
  }

  onDepartmentSubmit(data: any) {
    if (this.isEditMode() && this.editingDepartmentId()) {
      this.service.updateDepartment(this.editingDepartmentId()!, data).subscribe({
        next: () => {
          this.closeAddDepartmentModal();
          this.loadDepartments();
          void this.alerts.success('Department updated', 'The department was updated successfully.');
        },
        error: (error) => void this.alerts.error('Update failed', this.alerts.messageFrom(error, 'Failed to update department.'))
      });
    } else {
      this.service.createDepartment(data).subscribe({
        next: () => {
          this.closeAddDepartmentModal();
          this.loadDepartments();
          void this.alerts.success('Department created', 'The department was created successfully.');
        },
        error: (error) => void this.alerts.error('Creation failed', this.alerts.messageFrom(error, 'Failed to create department.'))
      });
    }
  }

  async deleteDepartment(id: string) {
    if (!await this.alerts.confirm('Delete department?', 'This action cannot be undone.', 'Delete')) return;

    this.service.deleteDepartment(id).subscribe({
      next: () => { this.loadDepartments(); void this.alerts.success('Department deleted'); },
      error: (error) => void this.alerts.error('Deletion failed', this.alerts.messageFrom(error, 'Failed to delete department.'))
    });
  }

  onSearchChange(event: any) {
    this.searchTerm.set(event.target.value);
    this.applyFilters();
  }

  onStatusFilterChange(event: any) {
    this.statusFilter.set(event.target.value);
    this.applyFilters();
  }

  applyFilters() {
    let filtered = [...this.departments()];

    if (this.searchTerm()) {
      filtered = filtered.filter(dept =>
        dept.name.toLowerCase().includes(this.searchTerm().toLowerCase()) ||
        dept.description?.toLowerCase().includes(this.searchTerm().toLowerCase())
      );
    }

    if (this.statusFilter()) {
      filtered = filtered.filter(dept => dept.status === this.statusFilter());
    }

    this.filteredDepartments.set(filtered);
  }

  getActiveDepartments(): number {
    return this.departments().filter((department) => this.isActiveStatus(department.status)).length;
  }

  getInactiveDepartments(): number {
    return this.departments().filter((department) => !this.isActiveStatus(department.status)).length;
  }

  private isActiveStatus(status: unknown): boolean {
    return String(status || 'active').trim().toLowerCase() === 'active';
  }
}
