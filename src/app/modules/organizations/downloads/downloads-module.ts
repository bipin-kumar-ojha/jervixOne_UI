import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { Downloads } from './downloads';

const routes: Routes = [{ path: '', component: Downloads }];

@NgModule({ imports: [CommonModule, RouterModule.forChild(routes)] })
export class DownloadsModule {}
