import { Injectable } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { Employee, EmployeeListQuery, EmployeeListResult, EmployeeStatus } from './employee.model';

@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private employeesCache: Employee[] | null = null;
  private employeeCache = new Map<string, Employee>();

  constructor(private api: ApiService) {}

  getEmployees(forceRefresh = false): Observable<Employee[]> {
    if (!forceRefresh && this.employeesCache) return of(this.employeesCache);
    return this.getEmployeeList().pipe(map((result) => result.employees));
  }

  getEmployeeList(query: EmployeeListQuery = {}): Observable<EmployeeListResult> {
    const endpoint = this.endpointWithQuery('employees', query);
    return this.api.get<any>(endpoint).pipe(
      map((response) => {
        const records = Array.isArray(response?.data) ? response.data : [];
        const employees = records.map((employee: any) => this.normalizeEmployee(employee));
        if (Object.keys(query).length === 0) this.employeesCache = employees;
        employees.forEach((employee: Employee) => this.employeeCache.set(employee._id, employee));
        return { employees, pagination: response?.pagination };
      }),
    );
  }

  createEmployee(data: FormData | Record<string, unknown>): Observable<any> {
    return this.api.post<any>('employees', data).pipe(
      tap((response) => {
        this.invalidateCache();
        const employee = response?.data?.employee;
        if (employee?._id) this.employeeCache.set(employee._id, this.normalizeEmployee(employee));
      }),
    );
  }

  updateEmployee(id: string, data: FormData | Record<string, unknown>): Observable<any> {
    return this.api.patch<any>(`employees/${encodeURIComponent(id)}`, data).pipe(
      tap((response) => {
        this.invalidateCache(id);
        const employee = response?.data?.employee || response?.data;
        if (employee?._id) this.employeeCache.set(employee._id, this.normalizeEmployee(employee));
      }),
    );
  }

  updateEmployeeStatus(id: string, status: EmployeeStatus, reason?: string): Observable<any> {
    return this.api.patch<any>(`employees/${encodeURIComponent(id)}/status`, { status, reason: reason || undefined }).pipe(
      tap(() => this.invalidateCache(id)),
    );
  }

  getEmployeeById(id: string): Observable<{ data: Employee; [key: string]: unknown }> {
    return this.api.get<any>(`employees/${encodeURIComponent(id)}`).pipe(
      map((response) => {
        const employee = this.normalizeEmployee(response?.data || {});
        this.employeeCache.set(id, employee);
        return { ...response, data: employee };
      }),
    );
  }

  invalidateCache(id?: string): void {
    this.employeesCache = null;
    if (id) this.employeeCache.delete(id); else this.employeeCache.clear();
  }

  private normalizeEmployee(value: any): Employee {
    const { salary: _legacySalary, salaryStructure: _legacySalaryStructure, ...safeValue } = value || {};
    return {
      ...safeValue,
      officialEmail: value?.officialEmail || value?.email || '',
      personalEmail: value?.personalEmail || '',
      employeeId: value?.employeeId || '',
      dateOfJoining: value?.dateOfJoining || '',
      status: String(value?.status || 'active').toLowerCase(),
      salaryStatus: value?.salaryStatus || 'not_assigned',
      payrollEligible: value?.payrollEligible === true,
      certifications: Array.isArray(value?.certifications) ? value.certifications : [],
      probationPeriod: value?.probationPeriod ?? 0,
      lastDrawnSalary: value?.lastDrawnSalary ?? 0,
    } as Employee;
  }

  private endpointWithQuery(endpoint: string, query: EmployeeListQuery): string {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    });
    const suffix = params.toString();
    return suffix ? `${endpoint}?${suffix}` : endpoint;
  }
}
