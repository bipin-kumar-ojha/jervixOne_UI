import { Injectable } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { Department } from './department.model';
import { ApiService } from '../../../core/services/api.service';

@Injectable({
  providedIn: 'root',
})
export class DepartmentsService {
  private departmentsCache: Department[] | null = null;

  constructor(private api: ApiService) {}

  getDepartments(forceRefresh = false): Observable<Department[]> {
    if (!forceRefresh && this.departmentsCache) {
      console.log('Using cached departments');
      return of(this.departmentsCache);
    }

    return this.api.get<any>('departments').pipe(
      map(res => {
        this.departmentsCache = res.data;
        console.log('Fetched departments from API', res.data);
        return res.data;
      })
    );
  }

  createDepartment(data: any) {
    this.departmentsCache = null;
    return this.api.post('departments', data);
  }

  updateDepartment(id: string, data: any) {
    this.departmentsCache = null;
    return this.api.put(`departments/${id}`, data);
  }

  deleteDepartment(id: string) {
    this.departmentsCache = null;
    return this.api.delete(`departments/${id}`);
  }

  getDepartmentById(id: string) {
    return this.api.get<any>(`departments/${id}`);
  }
}
