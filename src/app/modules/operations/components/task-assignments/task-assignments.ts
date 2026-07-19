import { CommonModule, LowerCasePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { Employee } from '../../../organizations/employees/employee.model';
import { EmployeesService } from '../../../organizations/employees/employees.service';
import { Project } from '../../projects/projects.model';
import { ProjectsService } from '../../projects/projects.service';
import { PermissionService } from '../../../../core/services/permission.service';
import {
  ApiTask,
  ApiTaskPriority,
  ApiTaskStatus,
  TaskResponse,
  TaskAssignmentsService,
} from './task-assignments.service';
import { Observable } from 'rxjs';

type TaskPriority = 'HIGH' | 'MEDIUM' | 'LOW';

interface AssignmentTaskTiming {
  estimatedMinutes: number;
  usedMinutes: number;
  remainingMinutes: number;
  actualHours: number;
  isTimerRunning: boolean;
  activeTimerStartedAt: string | null;
  capturedAtMs: number;
}

interface AssignmentTask {
  id: string;
  title: string;
  priority: TaskPriority;
  projectId: string;
  projectName: string;
  assignedTo: string;
  assignedToEmails: string[];
  assignedBy: string;
  estimated: string;
  timing: AssignmentTaskTiming;
  status: 'Assigned' | 'In Progress' | 'Paused' | 'Completed' | 'Blocked';
  dueDate: string;
}

@Component({
  selector: 'app-task-assignments',
  imports: [LowerCasePipe, CommonModule, FormsModule],
  templateUrl: './task-assignments.html',
  styleUrl: './task-assignments.scss',
})
export class TaskAssignments implements OnInit, OnDestroy {
  private employeesService = inject(EmployeesService);
  private projectsService = inject(ProjectsService);
  private taskAssignmentsService = inject(TaskAssignmentsService);
  private authService = inject(AuthService);
  private permissionService = inject(PermissionService);
  private cdr = inject(ChangeDetectorRef);

  readonly createPermission = 'taskAssignments.create';
  private timerIntervalId: ReturnType<typeof setInterval> | null = null;
  private updatingTaskIds = new Set<string>();

  employees: Employee[] = [];
  projects: Project[] = [];
  currentProjects: Project[] = [];
  isLoadingEmployees = false;
  isLoadingProjects = false;
  isLoadingTasks = false;
  isSavingTask = false;
  employeeLoadError = '';
  projectLoadError = '';
  taskLoadError = '';
  taskSaveError = '';
  assignedBy = 'User';
  currentUserEmail = '';

  assignmentForm = {
    title: '',
    projectId: '',
    assignedToEmployeeId: '',
    priority: 'MEDIUM' as TaskPriority,
    estimatedHours: null as number | null,
    dueDate: '',
  };

  tasks: AssignmentTask[] = [];

  ngOnInit(): void {
    const currentUser = this.authService.getUser();
    this.assignedBy = currentUser?.name || currentUser?.email || 'Current User';
    this.currentUserEmail = this.normalizeEmail(currentUser?.email || '');

    if (this.canCreateTaskAssignment()) {
      this.loadEmployees();
      this.loadProjects();
    }

    this.loadTasks();
    this.startTimerTick();
  }

  ngOnDestroy(): void {
    if (this.timerIntervalId) {
      clearInterval(this.timerIntervalId);
    }
  }

  canCreateTaskAssignment(): boolean {
    return this.permissionService.has(this.createPermission);
  }

  loadEmployees(): void {
    this.isLoadingEmployees = true;
    this.employeeLoadError = '';

    this.employeesService.getEmployees().subscribe({
      next: (employees) => {
        this.employees = employees || [];
        this.isLoadingEmployees = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Failed to load employees for task assignment:', error);
        this.employeeLoadError = 'Unable to load employees right now.';
        this.employees = [];
        this.isLoadingEmployees = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadProjects(): void {
    this.isLoadingProjects = true;
    this.projectLoadError = '';

    this.projectsService.getProjects().subscribe({
      next: (res) => {
        this.projects = res.data || [];
        this.currentProjects = this.projects.filter(
          (project) => project.status !== 'completed' && project.status !== 'cancelled',
        );
        this.isLoadingProjects = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Failed to load projects for task assignment:', error);
        this.projectLoadError = 'Unable to load projects right now.';
        this.projects = [];
        this.currentProjects = [];
        this.isLoadingProjects = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadTasks(): void {
    this.isLoadingTasks = true;
    this.taskLoadError = '';

    this.taskAssignmentsService.getTasks().subscribe({
      next: (res) => this.setLoadedTasks(res.data || []),
      error: (error) => {
        if (error?.status === 403) {
          this.loadMyTasks();
          return;
        }

        console.error('Failed to load task assignments:', error);
        this.taskLoadError = 'Unable to load task assignments right now.';
        this.tasks = [];
        this.isLoadingTasks = false;
        this.cdr.detectChanges();
      },
    });
  }

  private loadMyTasks(): void {
    this.taskAssignmentsService.getMyTasks().subscribe({
      next: (res) => this.setLoadedTasks(res.data || []),
      error: (error) => {
        console.error('Failed to load my task assignments:', error);
        this.taskLoadError = 'Unable to load task assignments right now.';
        this.tasks = [];
        this.isLoadingTasks = false;
        this.cdr.detectChanges();
      },
    });
  }

  createAssignment(): void {
    if (!this.canCreateTaskAssignment()) {
      this.taskSaveError = 'You do not have permission to assign tasks.';
      return;
    }

    const selectedProject = this.currentProjects.find(
      (project) => project._id === this.assignmentForm.projectId,
    );
    const selectedEmployee = this.employees.find(
      (employee) => employee._id === this.assignmentForm.assignedToEmployeeId,
    );

    if (!this.assignmentForm.title || !selectedProject || !selectedEmployee || !this.assignmentForm.dueDate) {
      return;
    }

    const payload = {
      title: this.assignmentForm.title.trim(),
      projectId: selectedProject._id || '',
      assignedTo: selectedEmployee._id,
      priority: this.toApiPriority(this.assignmentForm.priority),
      estimatedHours: this.assignmentForm.estimatedHours || null,
      dueDate: this.assignmentForm.dueDate,
    };

    this.isSavingTask = true;
    this.taskSaveError = '';

    this.taskAssignmentsService.createTask(payload).subscribe({
      next: (res) => {
        this.tasks = [this.mapTask(res.data), ...this.tasks];
        this.isSavingTask = false;
        this.resetAssignmentForm();
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Failed to create task assignment:', error);
        this.taskSaveError = 'Unable to create task right now.';
        this.isSavingTask = false;
        this.cdr.detectChanges();
      },
    });
  }

  startTask(task: AssignmentTask): void {
    if (!this.canCurrentUserAct(task) || this.isTaskUpdating(task)) {
      return;
    }

    this.runTaskAction(task, this.taskAssignmentsService.startTask(task.id), 'In Progress', 'start');
  }

  pauseTask(task: AssignmentTask): void {
    if (!this.canCurrentUserAct(task) || this.isTaskUpdating(task)) {
      return;
    }

    this.runTaskAction(task, this.taskAssignmentsService.pauseTask(task.id), 'Paused', 'pause');
  }

  resumeTask(task: AssignmentTask): void {
    if (!this.canCurrentUserAct(task) || this.isTaskUpdating(task)) {
      return;
    }

    this.runTaskAction(task, this.taskAssignmentsService.resumeTask(task.id), 'In Progress', 'resume');
  }

  completeTask(task: AssignmentTask): void {
    if (!this.canCurrentUserAct(task) || this.isTaskUpdating(task)) {
      return;
    }

    this.runTaskAction(task, this.taskAssignmentsService.completeTask(task.id), 'Completed', 'complete');
  }

  resetAssignmentForm(): void {
    this.assignmentForm = {
      title: '',
      projectId: '',
      assignedToEmployeeId: '',
      priority: 'MEDIUM',
      estimatedHours: null,
      dueDate: '',
    };
  }

  getEmployeeName(employee: Employee): string {
    return employee.name || employee.officialEmail || employee.personalEmail || 'Employee';
  }

  getProjectName(project: Project): string {
    return project.projectName || 'Project';
  }

  canCurrentUserAct(task: AssignmentTask): boolean {
    return task.assignedToEmails.includes(this.currentUserEmail);
  }

  isTaskUpdating(task: AssignmentTask): boolean {
    return this.updatingTaskIds.has(task.id);
  }

  getTaskUsedTime(task: AssignmentTask): string {
    return this.formatDuration(this.getLiveUsedMinutes(task));
  }

  getTaskTimeLeft(task: AssignmentTask): string {
    return this.formatDuration(this.getLiveRemainingMinutes(task));
  }

  getTaskElapsedTimer(task: AssignmentTask): string {
    if (!task.timing.isTimerRunning) {
      if (task.status === 'Assigned') {
        return 'Not started';
      }

      if (task.status === 'Completed') {
        return 'Completed';
      }

      if (task.status === 'Blocked') {
        return 'Blocked';
      }

      return 'Paused';
    }

    return this.formatDuration(this.getLiveUsedMinutes(task), true);
  }

  getTaskTimerPercent(task: AssignmentTask): number {
    if (!task.timing.estimatedMinutes) {
      return 0;
    }

    return Math.min((this.getLiveUsedMinutes(task) / task.timing.estimatedMinutes) * 100, 100);
  }

  private replaceTask(apiTask: ApiTask): void {
    const updatedTask = this.mapTask(apiTask);
    this.tasks = this.tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task));
    this.cdr.detectChanges();
  }

  private runTaskAction(
    task: AssignmentTask,
    request: Observable<TaskResponse>,
    expectedStatus: AssignmentTask['status'],
    actionName: string,
  ): void {
    this.updatingTaskIds.add(task.id);
    this.cdr.detectChanges();

    request.subscribe({
      next: (res) => {
        this.applyTaskStatus(task.id, expectedStatus, res.data);
        this.updatingTaskIds.delete(task.id);
        this.cdr.detectChanges();
      },
      error: (error) => {
        const message = String(error?.error?.message || '');

        if (message.toLowerCase().includes('already')) {
          this.applyTaskStatus(task.id, expectedStatus);
        } else {
          console.error(`Failed to ${actionName} task:`, error);
        }

        this.updatingTaskIds.delete(task.id);
        this.cdr.detectChanges();
      },
    });
  }

  private applyTaskStatus(
    taskId: string,
    status: AssignmentTask['status'],
    apiTask?: ApiTask,
  ): void {
    const mappedTask = apiTask ? this.mapTask(apiTask) : null;

    this.tasks = this.tasks.map((task) => {
      if (task.id !== taskId) {
        return task;
      }

      const nextTask = mappedTask || task;
      return {
        ...nextTask,
        status,
        timing: this.applyStatusToTiming(nextTask.timing, status),
      };
    });
  }

  private applyStatusToTiming(
    timing: AssignmentTaskTiming,
    status: AssignmentTask['status'],
  ): AssignmentTaskTiming {
    const elapsedSinceCapture = timing.isTimerRunning
      ? Math.max((Date.now() - timing.capturedAtMs) / 60000, 0)
      : 0;
    const usedMinutes = status === 'In Progress'
      ? timing.usedMinutes
      : timing.usedMinutes + elapsedSinceCapture;

    return {
      ...timing,
      usedMinutes,
      remainingMinutes: timing.estimatedMinutes
        ? Math.max(timing.estimatedMinutes - usedMinutes, 0)
        : timing.remainingMinutes,
      isTimerRunning: status === 'In Progress',
      capturedAtMs: Date.now(),
    };
  }

  private setLoadedTasks(tasks: ApiTask[]): void {
    this.tasks = tasks.map((task) => this.mapTask(task));
    this.isLoadingTasks = false;
    this.cdr.detectChanges();
  }

  private mapTask(task: ApiTask): AssignmentTask {
    const project = task.projectId;
    const assignee = task.assignedTo;
    const assignedBy = task.assignedBy;

    return {
      id: task._id,
      title: task.title,
      priority: this.fromApiPriority(task.priority),
      projectId: typeof project === 'string' ? project : project._id,
      projectName: typeof project === 'string' ? 'Project' : project.projectName || 'Project',
      assignedTo: typeof assignee === 'string' ? 'Employee' : this.getAssigneeName(assignee),
      assignedToEmails: typeof assignee === 'string' ? [] : this.getAssigneeEmails(assignee),
      assignedBy: typeof assignedBy === 'string' ? this.assignedBy : assignedBy.name || assignedBy.email || 'User',
      estimated: task.estimatedHours ? `${task.estimatedHours}h` : 'Not set',
      timing: this.mapTaskTiming(task),
      status: this.fromApiStatus(task.status),
      dueDate: this.formatDate(task.dueDate),
    };
  }

  private mapTaskTiming(task: ApiTask): AssignmentTaskTiming {
    const estimatedMinutes = this.toMinutes(task.timing?.estimatedMinutes, task.estimatedHours || 0);
    const fallbackUsedMinutes = Math.round(Number(task.actualHours || 0) * 60);
    const usedMinutes = Math.max(Math.round(Number(task.timing?.usedMinutes ?? fallbackUsedMinutes)), 0);
    const remainingMinutes = Math.max(
      Math.round(Number(task.timing?.remainingMinutes ?? estimatedMinutes - usedMinutes)),
      0,
    );

    return {
      estimatedMinutes,
      usedMinutes,
      remainingMinutes,
      actualHours: Number(task.timing?.actualHours ?? task.actualHours ?? usedMinutes / 60),
      isTimerRunning: Boolean(task.timing?.isTimerRunning ?? task.status === 'in-progress'),
      activeTimerStartedAt: task.timing?.activeTimerStartedAt || task.startedAt || null,
      capturedAtMs: Date.now(),
    };
  }

  private getAssigneeName(employee: {
    name?: string;
    officialEmail?: string;
    personalEmail?: string;
  }): string {
    return employee.name || employee.officialEmail || employee.personalEmail || 'Employee';
  }

  private getAssigneeEmails(employee: {
    officialEmail?: string;
    personalEmail?: string;
  }): string[] {
    return [employee.officialEmail, employee.personalEmail]
      .map((email) => this.normalizeEmail(email || ''))
      .filter((email): email is string => Boolean(email));
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private startTimerTick(): void {
    this.timerIntervalId = setInterval(() => {
      if (this.tasks.some((task) => task.timing.isTimerRunning)) {
        this.cdr.detectChanges();
      }
    }, 1000);
  }

  private getLiveUsedMinutes(task: AssignmentTask): number {
    if (!task.timing.isTimerRunning) {
      return task.timing.usedMinutes;
    }

    const elapsedSinceCapture = Math.max((Date.now() - task.timing.capturedAtMs) / 60000, 0);
    return task.timing.usedMinutes + elapsedSinceCapture;
  }

  private getLiveRemainingMinutes(task: AssignmentTask): number {
    if (!task.timing.estimatedMinutes) {
      return task.timing.remainingMinutes;
    }

    return Math.max(task.timing.estimatedMinutes - this.getLiveUsedMinutes(task), 0);
  }

  private toMinutes(timingMinutes: number | null | undefined, fallbackHours: number): number {
    if (typeof timingMinutes === 'number' && Number.isFinite(timingMinutes)) {
      return Math.max(Math.round(timingMinutes), 0);
    }

    return Math.max(Math.round(Number(fallbackHours || 0) * 60), 0);
  }

  private formatDuration(totalMinutes: number, includeSeconds = false): string {
    const totalSeconds = Math.max(Math.floor(totalMinutes * 60), 0);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (includeSeconds) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }

    if (hours) {
      return `${hours}h ${minutes}m`;
    }

    return `${minutes}m`;
  }

  private toApiPriority(priority: TaskPriority): ApiTaskPriority {
    return priority.toLowerCase() as ApiTaskPriority;
  }

  private fromApiPriority(priority: ApiTaskPriority): TaskPriority {
    return priority.toUpperCase() as TaskPriority;
  }

  private fromApiStatus(status: ApiTaskStatus): AssignmentTask['status'] {
    const statusLabels: Record<ApiTaskStatus, AssignmentTask['status']> = {
      assigned: 'Assigned',
      'in-progress': 'In Progress',
      paused: 'Paused',
      completed: 'Completed',
      blocked: 'Blocked',
    };

    return statusLabels[status];
  }

  private formatDate(value: string): string {
    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
}
