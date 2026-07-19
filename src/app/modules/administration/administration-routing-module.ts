import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Settings } from './settings/settings';

const routes: Routes = [
  { path: '', redirectTo: 'system-settings', pathMatch: 'full' },
  {
    path:'system-settings',
    component:Settings
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AdministrationRoutingModule { }
