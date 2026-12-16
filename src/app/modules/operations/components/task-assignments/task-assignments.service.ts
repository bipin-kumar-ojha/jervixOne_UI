import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';

export type ApiTaskStatus = 'assigned' | 'in-progress' | 'paused' | 'completed' | 'blocked';
export type ApiTaskPriority = 'low' | 'medium' | 'high';

export interface TaskAssignee {
  _id: string;
  name?: string;
  officialEmail?: string;
  personalEmail?: string;
  employeeId?: string;
}

export interface TaskProject {
  _id: string;
  projectName?: string;
  status?: string;
  priority?: string;
}

export interface TaskUser {
  _id: string;
  name?: string;
  email?: string;
}

export interface ApiTask {
  _id: string;
  taskCode?: string;
  projectId: string | TaskProject;
  title: string;
  description?: string;
  assignedTo: string | TaskAssignee;
  assignedBy: string | TaskUser;
  priority: ApiTaskPriority;
  estimatedHours?: number | null;
  actualHours?: number | null;
  dueDate: string;
  startedAt?: string | null;
  completedAt?: string | null;
  status: ApiTaskStatus;
  timing?: ApiTaskTiming;
}

export interface ApiTaskTiming {
  estimatedMinutes?: number | null;
  usedMinutes?: number | null;
  remainingMinutes?: number | null;
  actualHours?: number | null;
  isTimerRunning?: boolean;
  activeTimerStartedAt?: string | null;
}

export interface CreateTaskPayload {
  projectId: string;
  assignedTo: string;
  title: string;
  priority: ApiTaskPriority;
  estimatedHours?: number | null;
  dueDate: string;
}

export interface TaskListResponse {
  success: boolean;
  data: ApiTask[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface TaskResponse {
  success: boolean;
  message?: string;
  data: ApiTask;
}

@Injectable({
  providedIn: 'root',
})
export class TaskAssignmentsService {
  private api = inject(ApiService);
  private endpoint = 'tasks';

  getTasks(): Observable<TaskListResponse> {
    return this.api.get<TaskListResponse>(this.endpoint);
  }

  getMyTasks(): Observable<TaskListResponse> {
    return this.api.get<TaskListResponse>(`${this.endpoint}/my`);
  }

  createTask(payload: CreateTaskPayload): Observable<TaskResponse> {
    return this.api.post<TaskResponse>(this.endpoint, payload);
  }

  startTask(taskId: string): Observable<TaskResponse> {
    return this.api.patch<TaskResponse>(`${this.endpoint}/${taskId}/start`, {});
  }

  pauseTask(taskId: string): Observable<TaskResponse> {
    return this.api.patch<TaskResponse>(`${this.endpoint}/${taskId}/pause`, {});
  }

  resumeTask(taskId: string): Observable<TaskResponse> {
    return this.api.patch<TaskResponse>(`${this.endpoint}/${taskId}/resume`, {});
  }

  completeTask(taskId: string, actualHours?: number | null): Observable<TaskResponse> {
    return this.api.patch<TaskResponse>(`${this.endpoint}/${taskId}/complete`, { actualHours });
  }
}

