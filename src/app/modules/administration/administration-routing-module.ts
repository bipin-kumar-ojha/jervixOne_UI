import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Settings } from './settings/settings';
import { CompanyProfile } from './company-profile/company-profile';
import { moduleGuard } from '../../core/guards/module.guard';

const routes: Routes = [
  { path: '', redirectTo: 'company-profile', pathMatch: 'full' },
  {
    path: 'company-profile',
    component: CompanyProfile,
    canActivate: [moduleGuard],
    data: { moduleCode: 'COMPANY_PROFILE' },
  },
  {
    path: 'system-settings',
    component: Settings,
    canActivate: [moduleGuard],
    data: { moduleCode: 'SYSTEM_SETTINGS' },
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdministrationRoutingModule {}
