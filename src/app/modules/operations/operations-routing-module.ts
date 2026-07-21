import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Projects } from './components/projects/projects';
import { OperationsShell } from './pages/operations-shell/operations-shell';

const routes: Routes = [
  {
    path: '',
    component: OperationsShell,
    children: [
      {
        path: '',
        redirectTo: 'projects',
        pathMatch: 'full'
      },

      {
        path: 'projects',
        loadChildren: () =>
          import('./projects/projects-module').then(
            (m) => m.ProjectsModule
          )
      },
      {
        path: 'task-management',
        loadComponent: () =>
          import('./components/task-management/task-management').then(
            (m) => m.TaskManagement
          )
      },
      {
        path: 'task-assignments',
        loadComponent: () =>
          import('./components/task-assignments/task-assignments').then(
            (m) => m.TaskAssignments
          )
      },
      {
        path: 'reports',
        loadChildren: () =>
          import('./timesheet-report/timesheet-report-module').then(
            (m) => m.TimesheetReportModule
          )
      },
      {
        path: '**',
        redirectTo: 'projects'
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OperationsRoutingModule { }
