import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { moduleGuard } from '../../core/guards/module.guard';
import { SalaryComponentsList } from './salary-components/pages/list/salary-components-list';
import { SALARY_COMPONENT_PERMISSIONS } from './salary-components/models/salary-component.model';
import { SalaryTemplatesList } from './salary-templates/pages/list/salary-templates-list';
import { SALARY_TEMPLATE_PERMISSIONS } from './salary-templates/models/salary-template.model';

const routes: Routes = [
  { path: '', redirectTo: 'salary-components', pathMatch: 'full' },
  {
    path: 'salary-components',
    component: SalaryComponentsList,
    canActivate: [moduleGuard, permissionGuard],
    data: { moduleCode: 'SALARY_COMPONENTS', permission: SALARY_COMPONENT_PERMISSIONS.view },
  },
  { path: 'salary-components/create', redirectTo: 'salary-components', pathMatch: 'full' },
  { path: 'salary-components/:id/edit', redirectTo: 'salary-components', pathMatch: 'full' },
  {
    path: 'salary-templates',
    component: SalaryTemplatesList,
    canActivate: [moduleGuard, permissionGuard],
    data: { moduleCode: 'SALARY_TEMPLATES', permission: SALARY_TEMPLATE_PERMISSIONS.view },
  },
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class PayrollRoutingModule {}
