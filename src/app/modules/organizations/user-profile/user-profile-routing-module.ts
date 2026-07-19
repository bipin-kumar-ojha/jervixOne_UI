import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [{
  path: '',
  loadComponent: () => import('./pages/user-profile/user-profile').then((m) => m.UserProfile)
}];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class UserProfileRoutingModule {}
