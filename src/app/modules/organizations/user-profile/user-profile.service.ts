import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Injectable({ providedIn: 'root' })
export class UserProfileService {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  loadEmployeeProfile(): Observable<any | null> {
    const user = this.auth.getUser();
    const embedded = (user as any)?.employee || (user as any)?.employeeProfile;
    if (embedded) return of(embedded);

    return this.api.get<any>('employees/me').pipe(
      map((response) => response?.data || response?.employee || response),
      catchError(() => this.findEmployeeByAccount())
    );
  }

  private findEmployeeByAccount(): Observable<any | null> {
    const user = this.auth.getUser();
    const userId = user?._id || (user as any)?.id;
    const email = user?.email?.trim().toLowerCase();
    return this.api.get<any>('employees').pipe(
      map((response) => {
        const employees = Array.isArray(response) ? response : response?.data || [];
        return employees.find((employee: any) => {
          const linkedId = employee.user?._id || employee.user?.id || employee.userId;
          const emails = [employee.officialEmail, employee.personalEmail, employee.email]
            .filter(Boolean).map((value: string) => value.trim().toLowerCase());
          return (userId && linkedId === userId) || (!!email && emails.includes(email));
        }) || null;
      }),
      catchError(() => of(null))
    );
  }
}
