import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Injectable({
  providedIn: 'root',
})
export class ProjectAssignmentService {
  private api = inject(ApiService);
  private endpoint = 'project-assignments';

  // Assign project
  assignProject(projectId: string, payload: any): Observable<any> {
    return this.api.post(`${this.endpoint}/${projectId}`, payload);
  }

  // (Optional - future use) Get assignments of a project
  getProjectAssignments(projectId: string): Observable<any> {
    return this.api.get(`${this.endpoint}/${projectId}`);
  }

  // (Optional - future use) Remove assignment
  removeAssignment(assignmentId: string): Observable<any> {
    return this.api.delete(`${this.endpoint}/${assignmentId}`);
  }
}