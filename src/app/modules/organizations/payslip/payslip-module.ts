import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { Payslip } from './payslip';

const routes: Routes = [{ path: '', component: Payslip }];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class PayslipModule {}
