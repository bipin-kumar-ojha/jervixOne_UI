
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Home } from './components/home/home';
import { Onboarding } from './components/onboarding/onboarding';
import { DashboardRoutingModule } from './dashboard-routing-module';


@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    Home,
    Onboarding,
    DashboardRoutingModule,
  ]
})
export class DashboardModule { }
