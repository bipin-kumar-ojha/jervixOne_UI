import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuditLogs } from './components/audit-logs/audit-logs';
import { ActivityLogs } from './components/activity-logs/activity-logs';

const routes: Routes = [
  { path: '', redirectTo: 'audit-logs', pathMatch: 'full' },
  {
    path:'audit-logs',
    component:AuditLogs
  },
  {
    path: 'activity-logs',
    component:ActivityLogs
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ComplianceRoutingModule { }
