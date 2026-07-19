import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Home } from './components/home/home';
import { Onboarding } from './components/onboarding/onboarding';

const routes: Routes = [
  {
    path:'',
    component:Home
  },
  {
    path:'onboarding',
    component:Onboarding
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DashboardRoutingModule { }
