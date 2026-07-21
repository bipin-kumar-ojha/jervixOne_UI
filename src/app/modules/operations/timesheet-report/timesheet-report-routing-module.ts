import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TimesheetReport } from './pages/timesheet-report/timesheet-report';
import { permissionGuard } from '../../../core/guards/permission.guard';

const routes: Routes = [
  {
    path: '',
    component: TimesheetReport,
    canActivate: [permissionGuard],
    data: { permission: 'timesheetReports.view' },
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TimesheetReportRoutingModule {}
