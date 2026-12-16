import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DesignationService } from '../../designations.service';
import { FormField } from '../../../../../core/models/form-field.model';
import { Designation } from '../../designation.model';
import { DynamicFormModalComponent } from '../../../../../shared/dynamic-form-modal/dynamic-form-modal';
import { DesignationCard } from '../../components/designation-card/designation-card';
import { AlertService } from '../../../../../core/services/alert.service';

@Component({
  standalone: true,
  selector: 'app-designation-list',
  imports: [CommonModule, RouterModule, DynamicFormModalComponent, DesignationCard],
  templateUrl: './designation-list.html',
  styleUrl: './designation-list.scss',
})
export class DesignationList implements OnInit {
  private service = inject(DesignationService);
  private alerts = inject(AlertService);

  designations = signal<Designation[]>([]);
  filteredDesignations = signal<Designation[]>([]);
  loading = signal(false);
  showAddDesignation = signal(false);
  isEditMode = signal(false);
  editingDesignationId = signal<string | null>(null);
  searchTerm = signal('');
  departmentFilter = signal('');
  levelFilter = signal('');

  designationFields: FormField[] = [
    {
      type: 'text',
      name: 'name',
      label: 'Designation Name',
      placeholder: 'Enter Designation Name',
      required: true,
    },
    {
      type: 'textarea',
      name: 'description',
      label: 'Description',
      placeholder: 'Enter Description',
    }
  ];

  ngOnInit(): void {
    this.loading.set(true);

    this.service.getAllDesignations().subscribe({
      next: (data) => {
        this.designations.set(data || []);
        this.applyFilters();
        this.loading.set(false);
      },
      error: () => {
        this.designations.set([]);
        this.applyFilters();
        this.loading.set(false);
      },
    });
  }

  openAddDesignationModal() {
    this.isEditMode.set(false);
    this.editingDesignationId.set(null);
    this.showAddDesignation.set(true);
  }

  openEditDesignationModal(des: Designation) {
    this.isEditMode.set(true);
    this.editingDesignationId.set(des._id);
    this.showAddDesignation.set(true);
  }

  closeAddDesignationModal() {
    this.showAddDesignation.set(false);
    this.isEditMode.set(false);
    this.editingDesignationId.set(null);
  }

  onDesignationSubmit(data: any) {
    if (this.isEditMode() && this.editingDesignationId()) {
      this.service.updateDesignation(this.editingDesignationId()!, data).subscribe({
        next: () => {
          this.closeAddDesignationModal();
          this.ngOnInit();
          void this.alerts.success('Designation updated', 'The designation was updated successfully.');
        },
        error: (error) => void this.alerts.error('Update failed', this.alerts.messageFrom(error, 'Failed to update designation.')),
      });
    } else {
      this.service.createDesignation(data).subscribe({
        next: () => {
          this.closeAddDesignationModal();
          this.ngOnInit();
          void this.alerts.success('Designation created', 'The designation was created successfully.');
        },
        error: (error) => void this.alerts.error('Creation failed', this.alerts.messageFrom(error, 'Failed to create designation.')),
      });
    }
  }

  async deleteDesignation(id: string) {
    if (!await this.alerts.confirm('Delete designation?', 'This action cannot be undone.', 'Delete')) return;

    this.service.deleteDesignation(id).subscribe({
      next: () => { this.ngOnInit(); void this.alerts.success('Designation deleted'); },
      error: (error) => void this.alerts.error('Deletion failed', this.alerts.messageFrom(error, 'Failed to delete designation.')),
    });
  }

  onSearchChange(event: any) {
    this.searchTerm.set(event.target.value);
    this.applyFilters();
  }

  onDepartmentFilterChange(event: any) {
    this.departmentFilter.set(event.target.value);
    this.applyFilters();
  }

  onLevelFilterChange(event: any) {
    this.levelFilter.set(event.target.value);
    this.applyFilters();
  }

  applyFilters() {
    let filtered = [...this.designations()];

    if (this.searchTerm()) {
      filtered = filtered.filter(
        (des) =>
          des.name.toLowerCase().includes(this.searchTerm().toLowerCase()) ||
          des.description?.toLowerCase().includes(this.searchTerm().toLowerCase()),
      );
    }

    // if (this.departmentFilter()) {
    //   filtered = filtered.filter((des) => des.department === this.departmentFilter());
    // }

    if (this.levelFilter()) {
      filtered = filtered.filter((des) => des.level === this.levelFilter());
    }

    this.filteredDesignations.set(filtered);
  }

  getTotalFilledPositions(): number {
    return this.designations().reduce((total, des) => total + (des.filledPositions || 0), 0);
  }
}
