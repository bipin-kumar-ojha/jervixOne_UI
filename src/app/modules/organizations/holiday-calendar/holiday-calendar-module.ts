import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { HolidayCalendar } from './holiday-calendar';
import { permissionGuard } from '../../../core/guards/permission.guard';

const routes: Routes = [{ path: '', component: HolidayCalendar, canActivate: [permissionGuard], data: { permission: 'holidays.view' } }];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class HolidayCalendarModule {}
