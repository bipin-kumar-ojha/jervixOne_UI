import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuditLogs } from './components/audit-logs/audit-logs';

const routes: Routes = [
  {
    path: '',
    component:AuditLogs
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuditLogsRoutingModule { }
