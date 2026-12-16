import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Layout } from './components/layout/layout';
import { AuthGuard } from '../../core/guards/auth.guard';
import { moduleGuard } from '../../core/guards/module.guard';

const routes: Routes = [
  {
    path: '',
    component: Layout,
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard, moduleGuard],
    children: [
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
      {
        path: 'home',
        loadChildren: () => import('../../modules/dashboard/dashboard-module').then((m) => m.DashboardModule),
        data: { moduleCode: 'DASHBOARD' },
      },
      {
        path: 'dashboard',
        redirectTo: 'home',
        pathMatch: 'full',
      },
      {
        path: 'app',
        children: [
          {
            path: '',
            redirectTo: '/app/home',
            pathMatch: 'full',
          },
          {
            path: 'home',
            redirectTo: '/app/home',
            pathMatch: 'full',
          },
        ],
      },
      {
        path: 'users',
        loadChildren: () => import('../../modules/users/users-module').then((m) => m.UsersModule),
        data: { moduleCode: 'USERS' },
      },
      {
        path: 'roles',
        loadChildren: () => import('../../modules/roles/roles-module').then((m) => m.RolesModule),
        data: { moduleCode: 'ROLES' },
      },
      {
        path: 'audit-logs',
        loadChildren: () => import('../../modules/audit-logs/audit-logs-module').then((m) => m.AuditLogsModule),
        data: { moduleCode: 'AUDIT_LOGS' },
      },
      {
        path: 'organizations',
        loadChildren: () =>
          import('../../modules/organizations/organizations-module').then((m) => m.OrganizationsModule),
      },
      {
        path: 'operations',
        loadChildren: () => import('../../modules/operations/operations-module').then((m) => m.OperationsModule),
      },
      {
        path: 'attendance',
        loadChildren: () => import('../../modules/attendance/attendance-module').then((m) => m.AttendanceModule),
        data: { moduleCode: 'ATTENDANCE' },
      },
      {
        path: 'leaves',
        loadChildren: () => import('../../modules/leaves/leaves-module').then((m) => m.LeavesModule),
        data: { moduleCode: 'LEAVE_MANAGEMENT' },
      },
      {
        path: 'compliance',
        loadChildren: () => import('../../modules/compliance/compliance-module').then((m) => m.ComplianceModule),
      },
      {
        path: 'administration',
        loadChildren: () =>
          import('../../modules/administration/administration-module').then((m) => m.AdministrationModule),
      },
      {
        path: 'subscription',
        loadChildren: () =>
          import('../../modules/subscription/subscription-module').then((m) => m.SubscriptionModule),
      },
      {
        path: 'social-hub',
        loadChildren: () => import('../../modules/social-hub/social-hub-module').then((m) => m.SocialHubModule),
        data: { moduleCode: 'SOCIAL_HUB' },
      },
      {
        path: 'payroll',
        loadChildren: () => import('../../modules/payroll/payroll-module').then((m) => m.PayrollModule),
        data: { moduleCode: 'PAYROLL' },
      },

      // Direct convenient aliases matching backend module routes
      {
        path: 'employees',
        redirectTo: 'organizations/employees',
        pathMatch: 'full',
      },
      {
        path: 'departments',
        redirectTo: 'organizations/departments',
        pathMatch: 'full',
      },
      {
        path: 'teams',
        redirectTo: 'organizations/teams',
        pathMatch: 'full',
      },
      {
        path: 'designations',
        redirectTo: 'organizations/designations',
        pathMatch: 'full',
      },
      {
        path: 'projects',
        redirectTo: 'operations/projects',
        pathMatch: 'full',
      },
      {
        path: 'tasks',
        redirectTo: 'operations/task-assignments',
        pathMatch: 'full',
      },
      {
        path: 'timesheets',
        redirectTo: 'operations/reports',
        pathMatch: 'full',
      },
      {
        path: 'reports',
        redirectTo: 'operations/reports',
        pathMatch: 'full',
      },
      {
        path: 'support',
        redirectTo: 'organizations/support-tickets',
        pathMatch: 'full',
      },
      {
        path: 'support-tickets',
        redirectTo: 'organizations/support-tickets',
        pathMatch: 'full',
      },
      {
        path: 'hr-handbook',
        redirectTo: 'organizations/hr-handbook',
        pathMatch: 'full',
      },
      {
        path: 'knowledge-base',
        redirectTo: 'organizations/knowledge-base',
        pathMatch: 'full',
      },
      {
        path: 'announcements',
        redirectTo: 'organizations/announcements',
        pathMatch: 'full',
      },
      {
        path: 'holiday-calendar',
        redirectTo: 'organizations/holiday-calendar',
        pathMatch: 'full',
      },
      {
        path: 'downloads',
        redirectTo: 'organizations/downloads',
        pathMatch: 'full',
      },
      {
        path: 'company-profile',
        redirectTo: 'administration/company-profile',
        pathMatch: 'full',
      },
      {
        path: 'settings',
        redirectTo: 'administration/system-settings',
        pathMatch: 'full',
      },
      {
        path: 'invoice',
        redirectTo: 'subscription/invoices',
        pathMatch: 'full',
      },
      {
        path: 'invoices',
        redirectTo: 'subscription/invoices',
        pathMatch: 'full',
      },
      {
        path: 'billing',
        redirectTo: 'subscription/invoices',
        pathMatch: 'full',
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MainLayoutRoutingModule {}
