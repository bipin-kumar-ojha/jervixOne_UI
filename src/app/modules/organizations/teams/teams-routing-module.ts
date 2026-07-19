import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TeamList } from './pages/team-list/team-list';

const routes: Routes = [
  {
    path:'',
    component:TeamList
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TeamsRoutingModule { }
