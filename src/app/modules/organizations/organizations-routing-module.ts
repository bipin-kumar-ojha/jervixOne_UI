import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OrganizationShell } from './pages/organization-shell/organization-shell';
import { moduleGuard } from '../../core/guards/module.guard';

const routes: Routes = [
  {
    path: '',
    component: OrganizationShell,
    canActivateChild: [moduleGuard],
    children: [
      {
        path: '',
        redirectTo: 'employees',
        pathMatch: 'full',
      },
      {
        path: 'employees',
        loadChildren: () => import('./employees/employees-module').then((m) => m.EmployeesModule),
        data: { moduleCode: 'EMPLOYEES' },
      },
      {
        path: 'departments',
        loadChildren: () => import('./departments/departments-module').then((m) => m.DepartmentsModule),
        data: { moduleCode: 'DEPARTMENTS' },
      },
      {
        path: 'teams',
        loadChildren: () => import('./teams/teams-module').then((m) => m.TeamsModule),
        data: { moduleCode: 'TEAMS' },
      },
      {
        path: 'designations',
        loadChildren: () => import('./designations/designations-module').then((m) => m.DesignationsModule),
        data: { moduleCode: 'DESIGNATIONS' },
      },
      {
        path: 'reporting',
        loadChildren: () => import('./reporting/reporting-module').then((m) => m.ReportingModule),
        data: { moduleCode: 'EMPLOYEES' },
      },
      {
        path: 'invitations',
        loadChildren: () => import('./invitations/invitations-module').then((m) => m.InvitationsModule),
        data: { moduleCode: 'EMPLOYEES' },
      },
      {
        path: 'profile',
        loadChildren: () =>
          import('./organization-profile/organization-profile-module').then(
            (m) => m.OrganizationProfileModule
          ),
        data: { moduleCode: 'COMPANY_PROFILE' },
      },
      {
        path: 'user-profile',
        loadChildren: () => import('./user-profile/user-profile-module').then((m) => m.UserProfileModule),
      },
      {
        path: 'locations',
        loadChildren: () => import('./locations/locations-module').then((m) => m.LocationsModule),
        data: { moduleCode: 'DEPARTMENTS' },
      },
      {
        path: 'holiday-calendar',
        loadChildren: () => import('./holiday-calendar/holiday-calendar-module').then((m) => m.HolidayCalendarModule),
        data: { moduleCode: 'HOLIDAY_CALENDAR' },
      },
      {
        path: 'payslip',
        loadChildren: () => import('./payslip/payslip-module').then((m) => m.PayslipModule),
        data: { moduleCode: 'PAYSLIP' },
      },
      {
        path: 'hr-handbook',
        loadChildren: () => import('./hr-handbook/hr-handbook-module').then((m) => m.HrHandbookModule),
        data: { moduleCode: 'HR_HANDBOOK' },
      },
      {
        path: 'support-tickets',
        loadChildren: () => import('./support-tickets/support-tickets-module').then((m) => m.SupportTicketsModule),
        data: { moduleCode: 'SUPPORT_TICKETS' },
      },
      {
        path: 'knowledge-base',
        loadChildren: () => import('./knowledge-base/knowledge-base-module').then((m) => m.KnowledgeBaseModule),
        data: { moduleCode: 'KNOWLEDGE_BASE' },
      },
      {
        path: 'announcements',
        loadChildren: () => import('./announcements/announcements-module').then((m) => m.AnnouncementsModule),
        data: { moduleCode: 'ANNOUNCEMENTS' },
      },
      {
        path: 'downloads',
        loadChildren: () => import('./downloads/downloads-module').then((m) => m.DownloadsModule),
        data: { moduleCode: 'DOWNLOADS' },
      },
      {
        path: '**',
        redirectTo: 'employees',
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrganizationsRoutingModule {}
