import { inject, NgModule } from '@angular/core';
import { CanActivateFn, Router, RouterModule, Routes } from '@angular/router';
import { PermissionService } from '../../core/services/permission.service';
import { moduleGuard } from '../../core/guards/module.guard';

const anyPermission = (...keys: string[]): CanActivateFn => () => { const p = inject(PermissionService); const r = inject(Router); return keys.some((key) => p.has(key)) ? true : r.createUrlTree(['/app/home']); };

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/leave-shell/leave-shell').then((m) => m.LeaveShell),
    canActivate: [moduleGuard],
    canActivateChild: [moduleGuard],
    data: { moduleCode: 'LEAVE_MANAGEMENT' },
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/leave-dashboard/leave-dashboard').then((m) => m.LeaveDashboard), canActivate: [anyPermission('leave.view_own','leave.view_team','leave.view_all')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'apply', loadComponent: () => import('./pages/apply-leave/apply-leave').then((m) => m.ApplyLeave), canActivate: [anyPermission('leave.apply')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'my-requests', loadComponent: () => import('./pages/leave-requests/leave-requests').then((m) => m.LeaveRequests), canActivate: [anyPermission('leave.view_own')], data: { scope: 'mine', moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'my-balances', loadComponent: () => import('./pages/leave-balances/leave-balances').then((m) => m.LeaveBalances), canActivate: [anyPermission('leave.view_own')], data: { scope: 'mine', moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'team-calendar', loadComponent: () => import('./pages/team-calendar/team-calendar').then((m) => m.TeamCalendar), canActivate: [anyPermission('leave.view_team','leave.view_all')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'approvals', loadComponent: () => import('./pages/leave-approvals/leave-approvals').then((m) => m.LeaveApprovals), canActivate: [anyPermission('leave.approve','leave.reject')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'all-requests', loadComponent: () => import('./pages/leave-requests/leave-requests').then((m) => m.LeaveRequests), canActivate: [anyPermission('leave.view_all')], data: { scope: 'all', moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'types', loadComponent: () => import('./pages/leave-types/leave-types').then((m) => m.LeaveTypesPage), canActivate: [anyPermission('leave.type.view')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'policies', loadComponent: () => import('./pages/leave-policies/leave-policies').then((m) => m.LeavePoliciesPage), canActivate: [anyPermission('leave.policy.view')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'balances', loadComponent: () => import('./pages/leave-balances/leave-balances').then((m) => m.LeaveBalances), canActivate: [anyPermission('leave.balance.view')], data: { scope: 'admin', moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'reports', loadComponent: () => import('./pages/leave-reports/leave-reports').then((m) => m.LeaveReports), canActivate: [anyPermission('leave.report.view')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
      { path: 'settings', loadComponent: () => import('./pages/leave-settings/leave-settings').then((m) => m.LeaveSettingsPage), canActivate: [anyPermission('leave.settings.view','leave.setup')], data: { moduleCode: 'LEAVE_MANAGEMENT' } },
    ],
  },
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class LeavesRoutingModule {}
