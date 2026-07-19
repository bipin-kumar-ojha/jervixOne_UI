import { Injectable } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { Employee } from './employee.model';
import { ApiService } from '../../../core/services/api.service';

@Injectable({
  providedIn: 'root'
})
export class EmployeesService {

  private employeesCache: Employee[] | null = null;

  constructor(private api: ApiService) {}

  getEmployees(forceRefresh = false): Observable<Employee[]> {

    // ✅ RETURN CACHE
    if (!forceRefresh && this.employeesCache) {
      console.log('Using cached employees');
      return of(this.employeesCache);
    }

    // ✅ API CALL
    return this.api.get<any>('employees').pipe(
      map(res => {
        // Map API fields to frontend model
        const mapped = (res.data || []).map((emp: any) => ({
          ...emp,
          officialEmail: emp.officialEmail || emp.email || '',
          personalEmail: emp.personalEmail || emp.email || '',
          dateOfJoining: emp.createdAt || '',
          status: emp.status ? (emp.status.charAt(0).toUpperCase() + emp.status.slice(1)) : 'Active',
        }));
        this.employeesCache = mapped;
        console.log('Fetched employees from API', mapped);
        return mapped;
      })
    );
  }

  createEmployee(data: any) {
    this.employeesCache = null; // reset cache
    return this.api.post('employees', data);
  }

  updateEmployee(id: string, data: any) {
    this.employeesCache = null;
    return this.api.put(`employees/${id}`, data);
  }

  deleteEmployee(id: string) {
    this.employeesCache = null; // reset cache
    return this.api.delete(`employees/${id}`);
  }

  getEmployeeById(id: string) {
    return this.api.get<any>(`employees/${id}`).pipe(
      map(res => {
        const emp = res.data || {};
        return {
          ...res,
          data: {
            ...emp,
            officialEmail: emp.officialEmail || emp.email || '',
            personalEmail: emp.personalEmail || emp.email || '',
            certifications: emp.certifications || [],
            previousCompany: emp.previousCompany || '',
            previousDesignation: emp.previousDesignation || '',
            previousDuration: emp.previousDuration || '',
            lastDrawnSalary: emp.lastDrawnSalary || '',
            reasonForLeaving: emp.reasonForLeaving || '',
            emergencyContactName: emp.emergencyContactName || '',
            emergencyRelationship: emp.emergencyRelationship || '',
            emergencyPhone: emp.emergencyPhone || '',
            emergencyAddress: emp.emergencyAddress || '',
            pfDeclaration: emp.pfDeclaration ?? false,
            esiForm: emp.esiForm ?? false,
            professionalTax: emp.professionalTax ?? false,
            nomineeDetails: emp.nomineeDetails || '',
          }
        };
      })
    );
  }
}
