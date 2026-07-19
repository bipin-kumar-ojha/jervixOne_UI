import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OrganizationShell } from './pages/organization-shell/organization-shell';

const routes: Routes = [
  {
    path: '',
    component: OrganizationShell,
    children: [
      {
        path: '',
        redirectTo: 'employees',
        pathMatch: 'full'
      },

      // ✅ EMPLOYEES
      {
        path: 'employees',
        loadChildren: () =>
          import('./employees/employees-module').then(
            (m) => m.EmployeesModule
          )
      },

      // ✅ DEPARTMENTS
      {
        path: 'departments',
        loadChildren: () =>
          import('./departments/departments-module').then(
            (m) => m.DepartmentsModule
          )
      },

      // ✅ TEAMS
      {
        path: 'teams',
        loadChildren: () =>
          import('./teams/teams-module').then(
            (m) => m.TeamsModule
          )
      },

      // ✅ DESIGNATIONS
      {
        path: 'designations',
        loadChildren: () =>
          import('./designations/designations-module')
            .then(m => m.DesignationsModule)
      },

      // ✅ REPORTING (Hierarchy / Manager mapping)
      {
        path: 'reporting',
        loadChildren: () =>
          import('./reporting/reporting-module').then(
            (m) => m.ReportingModule
          )
      },

      // ✅ INVITATIONS (VERY IMPORTANT)
      {
        path: 'invitations',
        loadChildren: () =>
          import('./invitations/invitations-module').then(
            (m) => m.InvitationsModule
          )
      },

      // ✅ ORGANIZATION PROFILE
      {
        path: 'profile',
        loadChildren: () =>
          import('./organization-profile/organization-profile-module').then(
            (m) => m.OrganizationProfileModule
          )
      },

      {
        path: 'user-profile',
        loadChildren: () =>
          import('./user-profile/user-profile-module').then(
            (m) => m.UserProfileModule
          )
      },

      // ✅ LOCATIONS (Optional)
      {
        path: 'locations',
        loadChildren: () =>
          import('./locations/locations-module').then(
            (m) => m.LocationsModule
          )
      },

      // ⚠️ OPTIONAL FALLBACK
      {
        path: '**',
        redirectTo: 'employees'
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OrganizationsRoutingModule {}
