

import { Component, Output, EventEmitter, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ProjectsService } from '../../projects.service';
import { ProjectCurrency } from '../../projects.model';
import { PermissionService } from '../../../../../core/services/permission.service';

@Component({
  selector: 'app-project-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './project-create.html',
  styleUrl: './project-create.scss'
})
export class ProjectCreate {
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private projectService = inject(ProjectsService);
  private permissionService = inject(PermissionService);
  form: FormGroup;

  constructor() {
    this.form = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      startDate: ['', Validators.required],
      deliveryDate: ['', Validators.required],
      budget: ['', [Validators.required, Validators.min(0)]],
      currency: ['INR' satisfies ProjectCurrency, Validators.required],
      status: ['', Validators.required],
      priority: ['', Validators.required],
      techStacks: [''],
    });
  }

  submit() {
    if (!this.permissionService.has('projects.create')) return;

    if (this.form.valid) {

    const formValue = this.form.value;

    const payload = {
      projectName: formValue.name, // 🔥 mapping fix
      description: formValue.description,
      startDate: formValue.startDate,
      deliveryDate: formValue.deliveryDate,
      budget: Number(formValue.budget),
      currency: formValue.currency,
      status: formValue.status,
      priority: formValue.priority,
      techStacks: formValue.techStacks
        ? formValue.techStacks.split(',').map((t: string) => t.trim())
        : [],
    };

    this.projectService.createProject(payload).subscribe({
      next: () => {
        this.created.emit(); // notify parent
        this.close.emit();
      },
      error: (err) => {
        console.error('Error creating project', err);
      }
    });

  } else {
    this.form.markAllAsTouched();
  }
}

  onOnboard() {
    // TODO: handle onboard logic
  }
}
