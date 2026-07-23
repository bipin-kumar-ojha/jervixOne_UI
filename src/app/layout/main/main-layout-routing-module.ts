import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Layout } from './components/layout/layout';
import { AuthGuard } from '../../core/guards/auth.guard';

const routes: Routes = [
  {
    path:'',
    component:Layout,
    children: [
    {
      path: '',
      redirectTo: 'home',
      pathMatch: 'full'
    },
    {
      path: 'home',
      loadChildren: () => import('../../modules/dashboard/dashboard-module').then(m => m.DashboardModule),
      canActivate: [AuthGuard]
    },
    {
      path: 'app',
      children: [
        {
          path: '',
          redirectTo: '/app/home',
          pathMatch: 'full'
        },
        {
          path: 'home',
          redirectTo: '/app/home',
          pathMatch: 'full'
        }
      ]
    },
    {
      path: 'users',
      loadChildren: () => import('../../modules/users/users-module').then(m => m.UsersModule),
      canActivate: [AuthGuard]
    },
    {
      path: 'roles',
      loadChildren: () => import('../../modules/roles/roles-module').then(m => m.RolesModule),
      canActivate: [AuthGuard]
    },
    {
      path: 'audit-logs',
      loadChildren: () => import('../../modules/audit-logs/audit-logs-module').then(m => m.AuditLogsModule),
      canActivate: [AuthGuard]
    },
    {
      path: 'settings',
      loadChildren: () => import('../../modules/settings/settings-module').then(m => m.SettingsModule),
      canActivate: [AuthGuard]
    },
    {
      path:'organizations',
      loadChildren: () => import('../../modules/organizations/organizations-module').then(m => m.OrganizationsModule),
      canActivate: [AuthGuard]
    },
    {
      path:'operations',
      loadChildren: () => import('../../modules/operations/operations-module').then(m => m.OperationsModule),
      canActivate: [AuthGuard]
    },
    {
      path: 'attendance',
      loadChildren: () => import('../../modules/attendance/attendance-module').then(m => m.AttendanceModule),
      canActivate: [AuthGuard]
    },
    {
      path:'compliance',
      loadChildren: () => import('../../modules/compliance/compliance-module').then(m => m.ComplianceModule),
      canActivate: [AuthGuard]
    },
    {
      path:'administration',
      loadChildren: () => import('../../modules/administration/administration-module').then(m => m.AdministrationModule),
      canActivate: [AuthGuard]
    }
  ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MainLayoutRoutingModule { }
