import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EmployeeList } from './pages/employee-list/employee-list';
// import { EmployeeCreate } from './pages/employee-create/employee-create';

const routes: Routes = [
  { path: '', component: EmployeeList },
  {
    path: ':id',
    loadComponent: () =>
      import('./pages/employee-detail/employee-detail')
        .then(m => m.EmployeeDetail)
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class EmployeesRoutingModule { }
