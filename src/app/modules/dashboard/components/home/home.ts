import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { Employee } from '../../../organizations/employees/employee.model';
import { EmployeesService } from '../../../organizations/employees/employees.service';
import {
  ApiTask,
  TaskAssignmentsService,
} from '../../../operations/components/task-assignments/task-assignments.service';
import { Project } from '../../../operations/projects/projects.model';
import {
  ProjectTaskSummary,
  ProjectsService,
} from '../../../operations/projects/projects.service';

interface DashboardProject {
  project: Project;
  summary: ProjectTaskSummary | null;
  progress: number;
}

interface DashboardMetric {
  label: string;
  value: number;
  support: string;
  icon: 'employees' | 'projects' | 'tasks' | 'timer';
  loading: boolean;
}

interface QuickAction {
  label: string;
  permission: string;
  route: string;
  icon: 'employee' | 'project' | 'task' | 'user';
}

@Component({
  selector: 'app-home',
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private permissionService = inject(PermissionService);
  private cdr = inject(ChangeDetectorRef);
  private employeesService = inject(EmployeesService);
  private projectsService = inject(ProjectsService);
  private taskAssignmentsService = inject(TaskAssignmentsService);

  readonly today = new Date();
  readonly quickActions: QuickAction[] = [
    {
      label: 'Add Employee',
      permission: 'employee.create',
      route: '/app/organizations/employees',
      icon: 'employee',
    },
    {
      label: 'Create Project',
      permission: 'projects.create',
      route: '/app/operations/projects',
      icon: 'project',
    },
    {
      label: 'Assign Task',
      permission: 'taskAssignments.create',
      route: '/app/operations/task-assignments',
      icon: 'task',
    },
    {
      label: 'Add User',
      permission: 'users.create',
      route: '/app/users',
      icon: 'user',
    },
  ];

  firstName = 'there';
  orgName = '';
  employees: Employee[] = [];
  projects: Project[] = [];
  tasks: ApiTask[] = [];
  projectProgress: DashboardProject[] = [];
  employeeLoading = false;
  projectLoading = false;
  taskLoading = false;
  employeeError = '';
  projectError = '';
  taskError = '';
  now = Date.now();
  private tasksCapturedAt = Date.now();
  private displayedValues: Record<string, number> = {};
  private animationFrames = new Map<string, number>();
  private timerId: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;

  ngOnInit(): void {
    const user = this.authService.getUser();
    this.firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
    this.orgName = user?.organization?.name || localStorage.getItem('org_name') || 'Your organization';

    this.loadDashboard();
    this.timerId = setInterval(() => {
      this.now = Date.now();
      this.refreshView();
    }, 1000);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.timerId) clearInterval(this.timerId);
    this.animationFrames.forEach((frame) => cancelAnimationFrame(frame));
  }

  can(permission: string): boolean {
    return this.permissionService.has(permission);
  }

  get greeting(): string {
    const hour = this.today.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  get visibleQuickActions(): QuickAction[] {
    return this.quickActions.filter((action) => this.can(action.permission));
  }

  get metrics(): DashboardMetric[] {
    const metrics: DashboardMetric[] = [];

    if (this.can('employee.view')) {
      metrics.push({
        label: 'Total Employees',
        value: this.employees.length,
        support: `${this.activeEmployees} active team members`,
        icon: 'employees',
        loading: this.employeeLoading,
      });
    }

    if (this.can('projects.view')) {
      metrics.push({
        label: 'Active Projects',
        value: this.activeProjects.length,
        support: `${this.projects.length} projects in your workspace`,
        icon: 'projects',
        loading: this.projectLoading,
      });
    }

    if (this.can('taskAssignments.view')) {
      metrics.push(
        {
          label: 'Open Tasks',
          value: this.openTasks.length,
          support: `${this.dueSoonTasks.length} due within seven days`,
          icon: 'tasks',
          loading: this.taskLoading,
        },
        {
          label: 'Active Timers',
          value: this.activeTimers.length,
          support: this.activeTimers.length ? 'Work currently in progress' : 'No timers running now',
          icon: 'timer',
          loading: this.taskLoading,
        },
      );
    }

    return metrics.slice(0, 4);
  }

  get activeEmployees(): number {
    return this.employees.filter((employee) =>
      !employee.status || employee.status.toLowerCase() === 'active'
    ).length;
  }

  get activeProjects(): Project[] {
    return this.projects.filter((project) => project.status === 'active');
  }

  get openTasks(): ApiTask[] {
    return this.tasks.filter((task) => task.status !== 'completed');
  }

  get activeTimers(): ApiTask[] {
    return this.tasks.filter((task) =>
      Boolean(task.timing?.isTimerRunning ?? task.status === 'in-progress')
    );
  }

  get dueSoonTasks(): ApiTask[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const limit = new Date(today);
    limit.setDate(limit.getDate() + 7);

    return this.openTasks
      .filter((task) => {
        const dueDate = this.parseDate(task.dueDate);
        return dueDate && dueDate <= limit;
      })
      .sort((a, b) => this.dateValue(a.dueDate) - this.dateValue(b.dueDate))
      .slice(0, 5);
  }

  get workspaceSummary(): string {
    if (this.employeeLoading || this.projectLoading || this.taskLoading) {
      return `We're preparing the latest view of ${this.orgName}.`;
    }

    const parts: string[] = [];
    if (this.can('employee.view')) parts.push(`${this.activeEmployees} active team members`);
    if (this.can('projects.view')) parts.push(`${this.activeProjects.length} active projects`);
    if (this.can('taskAssignments.view')) parts.push(`${this.openTasks.length} open tasks`);

    if (!parts.length) return `Welcome back to ${this.orgName}.`;
    if (parts.length === 1) return `You have visibility into ${parts[0]}.`;

    return `Your workspace has ${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}.`;
  }

  loadDashboard(): void {
    if (this.can('employee.view')) this.loadEmployees();
    if (this.can('projects.view')) this.loadProjects();
    if (this.can('taskAssignments.view')) this.loadTasks();
  }

  loadEmployees(): void {
    this.employeeLoading = true;
    this.employeeError = '';
    this.employeesService.getEmployees().subscribe({
      next: (employees) => {
        this.employees = employees || [];
        this.employeeLoading = false;
        this.animateMetric('Total Employees', this.employees.length);
        this.refreshView();
      },
      error: () => {
        this.employees = [];
        this.employeeError = 'Employee data could not be loaded.';
        this.employeeLoading = false;
        this.refreshView();
      },
    });
  }

  loadProjects(): void {
    this.projectLoading = true;
    this.projectError = '';
    this.projectsService.getProjects().subscribe({
      next: (response) => {
        this.projects = response.data || [];
        this.loadProjectProgress(this.projects.slice(0, 5));
        this.refreshView();
      },
      error: () => {
        this.projects = [];
        this.projectProgress = [];
        this.projectError = 'Project data could not be loaded.';
        this.projectLoading = false;
        this.refreshView();
      },
    });
  }

  loadTasks(): void {
    this.taskLoading = true;
    this.taskError = '';
    this.taskAssignmentsService.getTasks().subscribe({
      next: (response) => this.setTasks(response.data),
      error: (error) => {
        if (error?.status === 403) {
          this.loadMyTasks();
          return;
        }
        this.handleTaskError();
      },
    });
  }

  private loadMyTasks(): void {
    this.taskAssignmentsService.getMyTasks().subscribe({
      next: (response) => this.setTasks(response.data),
      error: () => this.handleTaskError(),
    });
  }

  private setTasks(tasks: ApiTask[] | null | undefined): void {
    this.tasks = tasks || [];
    this.tasksCapturedAt = Date.now();
    this.taskLoading = false;
    this.animateMetric('Open Tasks', this.openTasks.length);
    this.animateMetric('Active Timers', this.activeTimers.length);
    this.refreshView();
  }

  private handleTaskError(): void {
    this.tasks = [];
    this.taskError = 'Task data could not be loaded.';
    this.taskLoading = false;
    this.refreshView();
  }

  private loadProjectProgress(projects: Project[]): void {
    if (!projects.length) {
      this.projectProgress = [];
      this.projectLoading = false;
      this.refreshView();
      return;
    }

    const requests = projects.map((project) => {
      if (!project._id) return of({ project, summary: null });
      return this.projectsService.getProjectTaskSummary(project._id).pipe(
        catchError(() => of({ success: false, data: null })),
        map((response) => ({ project, summary: response.data })),
      );
    });

    forkJoin(requests).subscribe({
      next: (items) => {
        this.projectProgress = items.map(({ project, summary }) => ({
          project,
          summary,
          progress: this.calculateProgress(summary),
        }));
        this.projectLoading = false;
        this.animateMetric('Active Projects', this.activeProjects.length);
        this.refreshView();
      },
      error: () => {
        this.projectProgress = projects.map((project) => ({ project, summary: null, progress: 0 }));
        this.projectLoading = false;
        this.refreshView();
      },
    });
  }

  private calculateProgress(summary: ProjectTaskSummary | null): number {
    const total = summary?.taskCounts.total || 0;
    if (!total) return 0;
    return Math.min(100, Math.round(((summary?.taskCounts.completed || 0) / total) * 100));
  }

  projectStatus(project: Project): string {
    return project.status.replace('-', ' ');
  }

  projectDeadlineState(project: Project): 'normal' | 'soon' | 'overdue' {
    if (project.status === 'completed' || project.status === 'cancelled') return 'normal';
    const due = this.parseDate(project.deliveryDate);
    if (!due) return 'normal';
    const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000);
    if (days < 0) return 'overdue';
    return days <= 7 ? 'soon' : 'normal';
  }

  taskAssignee(task: ApiTask): string {
    if (typeof task.assignedTo === 'string') return 'Team member';
    return task.assignedTo.name || task.assignedTo.officialEmail || task.assignedTo.personalEmail || 'Team member';
  }

  taskInitials(task: ApiTask): string {
    return this.initials(this.taskAssignee(task));
  }

  taskProject(task: ApiTask): string {
    if (typeof task.projectId === 'string') return 'Assigned project';
    return task.projectId.projectName || 'Assigned project';
  }

  elapsedTime(task: ApiTask): string {
    const usedMilliseconds = Math.max(0, Number(task.timing?.usedMinutes || 0) * 60_000);
    const isRunning = Boolean(task.timing?.isTimerRunning ?? task.status === 'in-progress');
    const runningMilliseconds = isRunning ? Math.max(0, this.now - this.tasksCapturedAt) : 0;
    const totalSeconds = Math.floor((usedMilliseconds + runningMilliseconds) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(seconds)}`;
  }

  initials(value: string): string {
    return value
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'TM';
  }

  displayedMetricValue(metric: DashboardMetric): number {
    return this.displayedValues[metric.label] ?? metric.value;
  }

  isOverdue(date: string): boolean {
    const parsed = this.parseDate(date);
    return Boolean(parsed && parsed.getTime() < Date.now());
  }

  private pad(value: number): string {
    return value.toString().padStart(2, '0');
  }

  private dateValue(value: string): number {
    return this.parseDate(value)?.getTime() || Number.MAX_SAFE_INTEGER;
  }

  private parseDate(value: string): Date | null {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  private animateMetric(label: string, target: number): void {
    if (typeof requestAnimationFrame === 'undefined' || target <= 0) {
      this.displayedValues[label] = target;
      return;
    }

    const existingFrame = this.animationFrames.get(label);
    if (existingFrame) cancelAnimationFrame(existingFrame);

    const startValue = this.displayedValues[label] || 0;
    const startedAt = performance.now();
    const duration = 420;
    const tick = (timestamp: number) => {
      const progress = Math.min(1, (timestamp - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.displayedValues[label] = Math.round(startValue + (target - startValue) * eased);
      this.refreshView();

      if (progress < 1) {
        this.animationFrames.set(label, requestAnimationFrame(tick));
      } else {
        this.animationFrames.delete(label);
      }
    };

    this.animationFrames.set(label, requestAnimationFrame(tick));
  }

  private refreshView(): void {
    if (!this.destroyed) this.cdr.detectChanges();
  }
}
