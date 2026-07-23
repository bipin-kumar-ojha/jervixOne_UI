import { inject, NgModule } from '@angular/core';
import { CanActivateFn, Router, RouterModule, Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { PermissionService } from '../../core/services/permission.service';

const attendanceLandingGuard: CanActivateFn = () => {
  const permissions = inject(PermissionService);
  const router = inject(Router);
  if (permissions.has('attendance.view')) return true;
  return permissions.has('attendance.view_own') ? router.createUrlTree(['/app/attendance/my']) : router.createUrlTree(['/app/home']);
};

const correctionAccessGuard: CanActivateFn = () => {
  const permissions = inject(PermissionService);
  const router = inject(Router);
  return permissions.has('attendance.request_correction') || permissions.has('attendance.approve_correction')
    ? true : router.createUrlTree(['/app/home']);
};

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/attendance-overview/attendance-overview').then((m) => m.AttendanceOverview),
    canActivate: [attendanceLandingGuard],
  },
  {
    path: 'my',
    loadComponent: () => import('./pages/my-attendance/my-attendance').then((m) => m.MyAttendancePage),
    canActivate: [permissionGuard],
    data: { permission: 'attendance.view_own' },
  },
  {
    path: 'corrections',
    loadComponent: () => import('./pages/attendance-corrections/attendance-corrections').then((m) => m.AttendanceCorrections),
    canActivate: [correctionAccessGuard],
  },
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class AttendanceRoutingModule {}
