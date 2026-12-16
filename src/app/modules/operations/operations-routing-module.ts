import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OperationsShell } from './pages/operations-shell/operations-shell';
import { moduleGuard } from '../../core/guards/module.guard';

const routes: Routes = [
  {
    path: '',
    component: OperationsShell,
    canActivateChild: [moduleGuard],
    children: [
      {
        path: '',
        redirectTo: 'projects',
        pathMatch: 'full',
      },
      {
        path: 'projects',
        loadChildren: () => import('./projects/projects-module').then((m) => m.ProjectsModule),
        data: { moduleCode: 'PROJECTS' },
      },
      {
        path: 'task-management',
        loadComponent: () =>
          import('./components/task-management/task-management').then((m) => m.TaskManagement),
        data: { moduleCode: 'TASKS' },
      },
      {
        path: 'task-assignments',
        loadComponent: () =>
          import('./components/task-assignments/task-assignments').then((m) => m.TaskAssignments),
        data: { moduleCode: 'TASKS' },
      },
      {
        path: 'activity',
        loadComponent: () => import('./components/activity/activity').then((m) => m.Activity),
        data: { moduleCode: 'PROJECTS' },
      },
      {
        path: 'reports',
        loadChildren: () =>
          import('./timesheet-report/timesheet-report-module').then((m) => m.TimesheetReportModule),
        data: { moduleCode: 'REPORTS' },
      },
      {
        path: '**',
        redirectTo: 'projects',
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OperationsRoutingModule {}
