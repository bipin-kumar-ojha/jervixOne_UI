import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { HrHandbook } from './hr-handbook';

const routes: Routes = [{ path: '', component: HrHandbook }];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class HrHandbookModule {}
