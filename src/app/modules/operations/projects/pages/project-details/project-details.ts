import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Project, ProjectCurrency } from '../../projects.model';
import {
  ProjectTaskEmployeeSummary,
  ProjectSummaryTask,
  ProjectTaskSummary,
  ProjectsService,
} from '../../projects.service';

@Component({
  selector: 'app-project-details',
  imports: [CommonModule, RouterModule],
  templateUrl: './project-details.html',
  styleUrl: './project-details.css',
})
export class ProjectDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private projectService = inject(ProjectsService);

  project = signal<Project | null>(null);
  taskSummary = signal<ProjectTaskSummary | null>(null);
  isLoading = signal(false);
  isTaskSummaryLoading = signal(false);
  loadError = signal('');
  taskSummaryError = signal('');

  ngOnInit(): void {
    const projectId = this.route.snapshot.paramMap.get('id');

    if (!projectId) {
      this.loadError.set('Project id is missing.');
      return;
    }

    this.loadProject(projectId);
    this.loadTaskSummary(projectId);
  }

  getProjectCurrency(project: Project): ProjectCurrency {
    return project.currency || 'INR';
  }

  getCompletionPercent(summary: ProjectTaskSummary): number {
    if (!summary.totalEstimatedMinutes) return 0;
    return Math.min(
      100,
      Math.round((summary.totalConsumedMinutes / summary.totalEstimatedMinutes) * 100),
    );
  }

  formatMinutes(minutes?: number | null): string {
    const safeMinutes = Math.max(0, Math.round(minutes || 0));
    const hours = Math.floor(safeMinutes / 60);
    const remainingMinutes = safeMinutes % 60;

    if (!hours) return `${remainingMinutes}m`;
    if (!remainingMinutes) return `${hours}h`;
    return `${hours}h ${remainingMinutes}m`;
  }

  getAssigneeName(task: ProjectSummaryTask): string {
    if (!task.assignedTo) return 'Unassigned';
    if (typeof task.assignedTo === 'string') return 'Employee';
    return task.assignedTo.name || task.assignedTo.email || task.assignedTo.officialEmail || 'Employee';
  }

  getAssignedByName(task: ProjectSummaryTask): string {
    if (!task.assignedBy) return 'User';
    if (typeof task.assignedBy === 'string') return 'User';
    return task.assignedBy.name || task.assignedBy.email || 'User';
  }

  formatStatus(status: string): string {
    return status.replace(/-/g, ' ');
  }

  getEmployeeWorkStatus(employee: ProjectTaskEmployeeSummary): string {
    if (employee.activeTaskCount > 0) return 'working';
    if (employee.completedTaskCount > 0) return 'completed';
    return 'idle';
  }

  private loadProject(projectId: string): void {
    this.isLoading.set(true);
    this.loadError.set('');

    this.projectService.getProjectById(projectId).subscribe({
      next: (res) => {
        this.project.set(res.data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load project details:', error);
        this.loadError.set('Unable to load project details right now.');
        this.isLoading.set(false);
      },
    });
  }

  private loadTaskSummary(projectId: string): void {
    this.isTaskSummaryLoading.set(true);
    this.taskSummaryError.set('');

    this.projectService.getProjectTaskSummary(projectId).subscribe({
      next: (res) => {
        this.taskSummary.set(res.data);
        this.isTaskSummaryLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load project task summary:', error);
        this.taskSummaryError.set('Unable to load project task details right now.');
        this.isTaskSummaryLoading.set(false);
      },
    });
  }
}
