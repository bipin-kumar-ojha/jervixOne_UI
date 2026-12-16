import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { permissionGuard } from '../../../core/guards/permission.guard';
import { SupportTickets } from './support-tickets';

const routes: Routes = [{
  path: '',
  component: SupportTickets,
  canActivate: [permissionGuard],
  data: { permissions: ['supportTickets.view', 'supportTickets.create'] },
}];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class SupportTicketsModule {}
