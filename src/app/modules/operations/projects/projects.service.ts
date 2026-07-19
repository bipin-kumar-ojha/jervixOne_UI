import { Injectable, inject } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { Project } from './projects.model';

export interface ProjectTaskSummary {
  projectId: string;
  projectName: string;
  totalEstimatedMinutes: number;
  totalConsumedMinutes: number;
  totalRemainingMinutes: number;
  taskCounts: {
    total: number;
    assigned: number;
    inProgress: number;
    paused: number;
    completed: number;
    blocked: number;
  };
  employees: ProjectTaskEmployeeSummary[];
  tasks: ProjectSummaryTask[];
}

interface ProjectTaskSummaryResponse {
  success: boolean;
  data: ProjectTaskSummaryBackendResponse;
}

interface ProjectTaskSummaryBackendResponse
  extends Partial<Omit<ProjectTaskSummary, 'taskCounts' | 'employees' | 'tasks'>> {
  taskCounts?: Partial<ProjectTaskSummary['taskCounts']>;
  taskStatusCounts?: Partial<Record<'assigned' | 'in-progress' | 'paused' | 'completed' | 'blocked', number>>;
  employees?: ProjectTaskEmployeeSummary[];
  employeeTaskTimeSummary?: ProjectTaskEmployeeSummary[];
  tasks?: Array<ProjectSummaryTask & { taskId?: string }>;
}

export interface ProjectTaskEmployeeSummary {
  employeeId: string;
  name: string;
  email?: string;
  totalConsumedMinutes: number;
  activeTaskCount: number;
  completedTaskCount: number;
  status: 'working' | 'completed' | 'idle' | string;
}

export interface ProjectSummaryTask {
  _id: string;
  title: string;
  status: 'assigned' | 'in-progress' | 'paused' | 'completed' | 'blocked' | string;
  priority: 'low' | 'medium' | 'high' | string;
  assignedTo?: {
    _id?: string;
    name?: string;
    email?: string;
    officialEmail?: string;
    personalEmail?: string;
  } | string;
  assignedBy?: {
    _id?: string;
    name?: string;
    email?: string;
  } | string;
  estimatedMinutes: number;
  consumedMinutes: number;
  remainingMinutes: number;
  startedAt?: string | null;
  completedAt?: string | null;
  dueDate?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class ProjectsService {
  private api = inject(ApiService);
  private endpoint = 'projects';
  private projectsCache: Project[] | null = null;

  getProjects(forceRefresh = false): Observable<{ success: boolean; data: Project[] }> {
    if (!forceRefresh && this.projectsCache) {
      return of({ success: true, data: this.projectsCache });
    }

    return this.api.get<{ success: boolean; data: Project[] }>(this.endpoint).pipe(
      tap((res) => {
        this.projectsCache = res.data || [];
      }),
    );
  }

  createProject(project: Project): Observable<any> {
    this.projectsCache = null;
    return this.api.post(this.endpoint, project);
  }

  getProjectById(id: string): Observable<{ success: boolean; data: Project }> {
    const cachedProject = this.projectsCache?.find((project) => project._id === id);

    if (cachedProject) {
      return of({ success: true, data: cachedProject });
    }

    return this.api.get<{ success: boolean; data: Project }>(`${this.endpoint}/${id}`).pipe(
      tap((res) => {
        if (!res.data) return;

        const projectIndex = this.projectsCache?.findIndex((project) => project._id === res.data._id) ?? -1;
        if (this.projectsCache && projectIndex >= 0) {
          this.projectsCache[projectIndex] = res.data;
        }
      }),
    );
  }

  getProjectTaskSummary(projectId: string): Observable<{ success: boolean; data: ProjectTaskSummary }> {
    return this.api.get<ProjectTaskSummaryResponse>(`${this.endpoint}/${projectId}/task-summary`).pipe(
      map((res) => ({
        success: res.success,
        data: this.normalizeProjectTaskSummary(res.data),
      })),
    );
  }

  private normalizeProjectTaskSummary(summary: ProjectTaskSummaryBackendResponse): ProjectTaskSummary {
    const statusCounts = (summary.taskCounts || summary.taskStatusCounts || {}) as Record<string, number | undefined>;
    const assigned = Number(statusCounts['assigned'] || 0);
    const inProgress = Number(statusCounts['inProgress'] || statusCounts['in-progress'] || 0);
    const paused = Number(statusCounts['paused'] || 0);
    const completed = Number(statusCounts['completed'] || 0);
    const blocked = Number(statusCounts['blocked'] || 0);

    return {
      projectId: summary.projectId || '',
      projectName: summary.projectName || '',
      totalEstimatedMinutes: Number(summary.totalEstimatedMinutes || 0),
      totalConsumedMinutes: Number(summary.totalConsumedMinutes || 0),
      totalRemainingMinutes: Number(summary.totalRemainingMinutes || 0),
      taskCounts: {
        total: Number(statusCounts['total'] || assigned + inProgress + paused + completed + blocked),
        assigned,
        inProgress,
        paused,
        completed,
        blocked,
      },
      employees: summary.employees || summary.employeeTaskTimeSummary || [],
      tasks: (summary.tasks || []).map((task) => ({
        ...task,
        _id: task._id || task.taskId || '',
      })),
    };
  }
}
