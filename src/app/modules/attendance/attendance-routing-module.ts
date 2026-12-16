import { inject, NgModule } from '@angular/core';
import { CanActivateFn, Router, RouterModule, Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { moduleGuard } from '../../core/guards/module.guard';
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
const settingsAccessGuard: CanActivateFn = () => { const permissions = inject(PermissionService); const router = inject(Router); return permissions.has('attendance.settings.view') || permissions.has('attendance.settings.update') ? true : router.createUrlTree(['/app/home']); };

const routes: Routes = [
  {
    path: '',
    canActivate: [moduleGuard],
    canActivateChild: [moduleGuard],
    data: { moduleCode: 'ATTENDANCE' },
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/attendance-overview/attendance-overview').then((m) => m.AttendanceOverview),
        canActivate: [attendanceLandingGuard],
      },
      {
        path: 'my',
        loadComponent: () => import('./pages/my-attendance/my-attendance').then((m) => m.MyAttendancePage),
        canActivate: [permissionGuard],
        data: { permission: 'attendance.view_own', moduleCode: 'ATTENDANCE' },
      },
      {
        path: 'portal',
        redirectTo: 'my',
        pathMatch: 'full',
      },
      { path: 'today', redirectTo: 'my', pathMatch: 'full' },
      { path: 'daily', redirectTo: '', pathMatch: 'full' },
      { path: 'monthly', redirectTo: '', pathMatch: 'full' },
      {
        path: 'biometric-import',
        loadComponent: () => import('./pages/biometric-import/biometric-import').then((m) => m.BiometricImport),
        canActivate: [permissionGuard],
        data: { permission: 'attendance.biometric.import', moduleCode: 'ATTENDANCE' },
      },
      {
        path: 'import-history',
        loadComponent: () => import('./pages/biometric-import/biometric-import').then((m) => m.BiometricImport),
        canActivate: [permissionGuard],
        data: { permission: 'attendance.biometric.import', moduleCode: 'ATTENDANCE' },
      },
      {
        path: 'manual',
        loadComponent: () => import('./pages/manual-attendance/manual-attendance').then((m) => m.ManualAttendance),
        canActivate: [permissionGuard],
        data: { permission: 'attendance.manual.create', moduleCode: 'ATTENDANCE' },
      },
      { path: 'approvals', redirectTo: '', pathMatch: 'full' },
      {
        path: 'settings',
        loadComponent: () => import('./pages/attendance-settings/attendance-settings').then((m) => m.AttendanceSettingsPage),
        canActivate: [settingsAccessGuard],
        data: { moduleCode: 'ATTENDANCE' },
      },
      {
        path: 'corrections',
        loadComponent: () => import('./pages/attendance-corrections/attendance-corrections').then((m) => m.AttendanceCorrections),
        canActivate: [correctionAccessGuard],
        data: { moduleCode: 'ATTENDANCE' },
      },
    ],
  },
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class AttendanceRoutingModule {}
