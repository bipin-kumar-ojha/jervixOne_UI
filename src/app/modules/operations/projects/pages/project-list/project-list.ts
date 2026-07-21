import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ProjectCreate } from '../project-create/project-create';
import { Project, ProjectCurrency } from '../../projects.model';
import { ProjectsService } from '../../projects.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PermissionService } from '../../../../../core/services/permission.service';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [ProjectCreate, CommonModule, RouterModule],
  templateUrl: './project-list.html',
  styleUrl: './project-list.scss',
})
export class ProjectList implements OnInit {
  showCreateProject = signal(false);

  private projectService = inject(ProjectsService);
  private permissionService = inject(PermissionService);
  readonly createPermission = 'projects.create';
  projects = signal<Project[]>([]);
  searchTerm = signal('');
  selectedStatus = signal('all');
  selectedPriority = signal('all');

  totalInrBudget = computed(() =>
    this.projects()
      .filter((project) => this.getProjectCurrency(project) === 'INR')
      .reduce((total, project) => total + (Number(project.budget) || 0), 0)
  );
  totalUsdBudget = computed(() =>
    this.projects()
      .filter((project) => this.getProjectCurrency(project) === 'USD')
      .reduce((total, project) => total + (Number(project.budget) || 0), 0)
  );
  activeProjects = computed(
    () => this.projects().filter((project) => this.normalizeValue(project.status) === 'active').length,
  );
  completedProjects = computed(
    () => this.projects().filter((project) => this.normalizeValue(project.status) === 'completed').length,
  );
  criticalProjects = computed(
    () => this.projects().filter((project) => this.normalizeValue(project.priority) === 'critical').length,
  );
  filteredProjects = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const status = this.selectedStatus();
    const priority = this.selectedPriority();

    return this.projects().filter((project) => {
      const matchesSearch =
        !search ||
        project.projectName.toLowerCase().includes(search) ||
        project.description.toLowerCase().includes(search) ||
        project.techStacks.some((tech) => tech.toLowerCase().includes(search));
      const matchesStatus = status === 'all' || this.normalizeValue(project.status) === status;
      const matchesPriority = priority === 'all' || this.normalizeValue(project.priority) === priority;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  });
  highestPriority = computed(() => {
    const priorityRank: Record<Project['priority'], number> = {
      critical: 4,
      high: 3,
      medium: 2,
      low: 1,
    };
    const highest = this.projects().reduce<Project['priority'] | null>((topPriority, project) => {
      if (!topPriority || priorityRank[project.priority] > priorityRank[topPriority]) {
        return project.priority;
      }

      return topPriority;
    }, null);

    return highest ? highest.replace('-', ' ') : 'None';
  });

  private normalizeValue(value: unknown): string {
    return String(value || '').trim().toLowerCase();
  }

  ngOnInit() {
    this.loadProjects();
  }

  loadProjects() {
    this.projectService.getProjects().subscribe({
      next: (res) => {
        this.projects.set(res.data);
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  openCreateProject() {
    if (!this.canCreateProject()) return;

    this.showCreateProject.set(true);
  }

  canCreateProject(): boolean {
    return this.permissionService.has(this.createPermission);
  }

  closeCreateProject() {
    this.showCreateProject.set(false);
    this.loadProjects();
  }

  getProjectCurrency(project: Project): ProjectCurrency {
    return project.currency || 'INR';
  }

  updateSearchTerm(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  updateStatusFilter(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value);
  }

  updatePriorityFilter(event: Event): void {
    this.selectedPriority.set((event.target as HTMLSelectElement).value);
  }
}
