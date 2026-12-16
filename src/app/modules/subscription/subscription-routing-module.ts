import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SubscriptionOverview } from './pages/subscription-overview/subscription-overview';
import { Invoices } from './pages/invoices/invoices';
const routes: Routes = [{ path: '', component: SubscriptionOverview }, { path: 'invoices', component: Invoices }];
@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] }) export class SubscriptionRoutingModule {}
